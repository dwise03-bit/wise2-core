package com.wise2.atak.radio

object Kiss {
    const val FEND: Byte = 0xC0.toByte()
    const val FESC: Byte = 0xDB.toByte()
    const val TFEND: Byte = 0xDC.toByte()
    const val TFESC: Byte = 0xDD.toByte()
    const val MAX_PAYLOAD = 4096
    fun encode(payload: ByteArray, port: Int = 0): ByteArray {
        require(port in 0..15 && payload.size in 1..MAX_PAYLOAD)
        val out = ArrayList<Byte>()
        out += FEND; out += (port shl 4).toByte()
        payload.forEach { b -> when(b) {
            FEND -> { out += FESC; out += TFEND }
            FESC -> { out += FESC; out += TFESC }
            else -> out += b
        }}
        out += FEND
        return out.toByteArray()
    }
    class Decoder(private val onFrame: (port: Int, payload: ByteArray) -> Unit) {
        private val buf = ArrayList<Byte>()
        private var escaped = false
        private var active = false
        private var invalid = false
        fun accept(bytes: ByteArray) {
            for (b in bytes) {
                if (b == FEND) {
                    val frame = if(active && !invalid && !escaped && buf.size > 1 && (buf[0].toInt() and 15)==0) buf.toByteArray() else null
                    buf.clear(); escaped=false; invalid=false; active=true
                    if(frame != null) onFrame((frame[0].toInt() ushr 4) and 15, frame.copyOfRange(1,frame.size))
                    continue
                }
                if(!active || invalid) continue
                if(escaped) {
                    when(b) { TFEND -> buf += FEND; TFESC -> buf += FESC; else -> invalid=true }
                    escaped=false
                } else if(b==FESC) escaped=true else buf += b
                if(buf.size > MAX_PAYLOAD+1 || invalid) { invalid=true; buf.clear() }
            }
        }
    }
}
