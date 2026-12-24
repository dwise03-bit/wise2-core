package com.wise2.fieldtech.domain.calc

import com.google.common.truth.Truth.assertThat
import org.junit.Test

class ThermodynamicEngineTest {
    @Test fun `interpolates R410A dew without extrapolation`() {
        assertThat(ThermodynamicEngine.dewSaturationF("R-410A", 118.0)).isWithin(0.35).of(39.8)
        assertThat(ThermodynamicEngine.dewSaturationF("R-410A", 40.0)).isNull()
    }

    @Test fun `evaluates superheat and subcooling with dew and bubble`() {
        val result = ThermodynamicEngine.evaluate("R-410A", 118.0, 350.0, 55.0, 95.0)
        assertThat(result!!.superheatF).isWithin(0.35).of(15.2)
        assertThat(result.subcoolingF).isWithin(0.35).of(11.7)
    }

    @Test fun `R454B dew and bubble differ at glide`() {
        assertThat(ThermodynamicEngine.dewSaturationF("R-454B", 118.0)).isWithin(0.55).of(44.9)
        assertThat(ThermodynamicEngine.bubbleSaturationF("R-454B", 118.0)).isWithin(0.55).of(42.2)
    }
}