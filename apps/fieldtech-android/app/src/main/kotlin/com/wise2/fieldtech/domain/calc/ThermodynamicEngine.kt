package com.wise2.fieldtech.domain.calc

/** Refrigerants supported by the local field PT lookup. */
enum class Refrigerant(val displayName: String) {
    R410A("R-410A"), R22("R-22"), R32("R-32"), R454B("R-454B"), R407C("R-407C"), R134A("R-134a");

    companion object {
        fun parse(value: String?): Refrigerant? = value?.uppercase()?.replace("-", "")?.let {
            when (it) {
                "R410A", "410A" -> R410A
                "R22", "22" -> R22
                "R32", "32" -> R32
                "R454B", "454B" -> R454B
                "R407C", "407C" -> R407C
                "R134A", "134A" -> R134A
                else -> null
            }
        }
    }
}

data class ThermodynamicResult(
    val saturationF: Double,
    val superheatF: Double? = null,
    val subcoolingF: Double? = null,
    val enthalpyBtuPerLb: Double? = null,
)

/**
 * Deterministic dew/bubble PT interpolation for field diagnostics. Tables are generated
 * from CoolProp (see scripts/hvac/generate-pt-tables.py). Follow the equipment data plate
 * and manufacturer instructions; the technician makes the final call. Never extrapolate.
 */
object ThermodynamicEngine {
    fun saturationF(refrigerant: String?, pressurePsig: Double): Double? =
        dewSaturationF(refrigerant, pressurePsig)

    fun dewSaturationF(refrigerant: String?, pressurePsig: Double): Double? =
        dewSaturationF(Refrigerant.parse(refrigerant), pressurePsig)

    fun bubbleSaturationF(refrigerant: String?, pressurePsig: Double): Double? =
        bubbleSaturationF(Refrigerant.parse(refrigerant), pressurePsig)

    fun dewSaturationF(refrigerant: Refrigerant?, pressurePsig: Double): Double? =
        interpolate(GeneratedPtTables.byRefrigerant[refrigerant]?.dew, pressurePsig)

    fun bubbleSaturationF(refrigerant: Refrigerant?, pressurePsig: Double): Double? =
        interpolate(GeneratedPtTables.byRefrigerant[refrigerant]?.bubble, pressurePsig)

    fun evaluate(
        refrigerant: String?,
        suctionPsig: Double?,
        liquidPsig: Double?,
        suctionLineF: Double?,
        liquidLineF: Double?,
    ): ThermodynamicResult? {
        val suctionSat = suctionPsig?.let { dewSaturationF(refrigerant, it) } ?: return null
        val liquidSat = liquidPsig?.let { bubbleSaturationF(refrigerant, it) }
        return ThermodynamicResult(
            saturationF = suctionSat,
            superheatF = suctionLineF?.minus(suctionSat)?.round1(),
            subcoolingF = liquidSat?.let { sat -> liquidLineF?.let { line -> (sat - line).round1() } },
        )
    }

    private fun interpolate(table: List<PtPair>?, pressurePsig: Double): Double? {
        if (table == null || table.size < 2 || !pressurePsig.isFinite()) return null
        val minP = table.first().psig
        val maxP = table.last().psig
        if (pressurePsig < minP || pressurePsig > maxP) return null
        if (pressurePsig == table.first().psig) return table.first().tempF.round1()
        if (pressurePsig == table.last().psig) return table.last().tempF.round1()
        val upperIdx = table.indexOfFirst { pressurePsig <= it.psig }
        if (upperIdx <= 0) return null
        val lower = table[upperIdx - 1]
        val upper = table[upperIdx]
        val ratio = (pressurePsig - lower.psig) / (upper.psig - lower.psig)
        return (lower.tempF + ratio * (upper.tempF - lower.tempF)).round1()
    }

    private fun Double.round1() = kotlin.math.round(this * 10.0) / 10.0
}