import { Long } from "../struct/Long";

/**二进制数据处理接口*/
export class Byte {
    /**大端字节序*/
    public static readonly BIG_ENDIAN = "bigEndian";
    /**小端字节序*/
    public static readonly LITTLE_ENDIAN = "littleEndian";
    /**系统大小端标志 */
    private static _sysEndian: string = undefined;
    /**long缓冲区 */
    private static longBuffer = Long.fromNumber(0);
    /**字节缓冲区 */
    private static bytesBuffer = new Array<number>(8);
    /**备用池 */
    private static POOL: Byte[] = [];


    /**获取当前主机的字节序*/
    public static getSystemEndian(): string {
        if (!Byte._sysEndian) {
            const buffer = new ArrayBuffer(2);
            new DataView(buffer).setInt16(0, 256, true);
            Byte._sysEndian = (new Int16Array(buffer))[0] === 256 ? Byte.LITTLE_ENDIAN : Byte.BIG_ENDIAN;
        }
        return Byte._sysEndian;
    }

    /**
    * 从池中拿
    */
    public static createFromPool(): Byte {
        const v = this.POOL.pop() || new Byte();
        v.pos = 0;
        return v;
    }


    /**
     * 返回池中
     * @param byte 
     */
    public static recoverToPool(byte: Byte): void {
        if (this.POOL.indexOf(byte) === -1) {
            this.POOL.push(byte);
        }
    }

    ///////////////////////////////////////////////////////

    /**是否为小端数据。*/
    protected _little = false;
    /**分配基数 */
    private _allocated_ = 8;
    /** DataView*/
    protected _dataView: DataView;
    /** 原始数据*/
    protected _u8d: Uint8Array;
    /**当前位置 */
    protected _pos = 0;
    /**长度 */
    protected _length = 0;

    /**
     * 创建一个实例
     * @param	data	用于指定初始化的元素数目，或者用于初始化的TypedArray对象、ArrayBuffer对象。如果无，则预分配一定的内存空间，当可用空间不足时，优先使用这部分内存，如果还不够，则重新分配所需内存。
     */
    constructor(data?: any) {
        if (data) {
            this._u8d = new Uint8Array(data);
            this._dataView = new DataView(this._u8d.buffer);
            this._length = this._dataView.byteLength;
            this._allocated_ = this._length;
        }
        else {
            this.resizeBuffer(this._allocated_);
        }
    }

    /**
    * 清除字节数组的内容，并将 length 和 pos 属性重置为 0。调用此方法将释放 Byte 实例占用的内存。
    */
    public clear(): void {
        this._pos = 0;
        this.length = 0;
    }

    /**
     * 获取字节数组
     * @returns 
     */
    public getUint8Array(): Uint8Array {
        return this._u8d;
    }

    /**
     * 获取此对象的 ArrayBuffer 数据，数据只包含有效数据部分。
     */
    public get buffer(): ArrayBuffer {
        const rstBuffer = this._dataView.buffer;
        if (rstBuffer.byteLength === this._length) {
            return rstBuffer;
        }
        return rstBuffer.slice(0, this._length);
    }

    /**实例的字节序*/
    public get endian(): string {
        return this._little ? Byte.LITTLE_ENDIAN : Byte.BIG_ENDIAN;
    }

    public set endian(value: string) {
        this._little = (value === Byte.LITTLE_ENDIAN);
    }

    /**对象的长度（以字节为单位）*/
    public set length(newLen: number) {
        if (this._allocated_ < newLen) {
            this._allocated_ = Math.floor(Math.max(newLen, this._allocated_ * 2));
            this.resizeBuffer(this._allocated_);
        }
        else if (this._allocated_ > newLen) {
            this._allocated_ = newLen;
            this.resizeBuffer(this._allocated_);
        }
        this._length = newLen;
    }

    public get length(): number {
        return this._length;
    }

    /**
     * 移动或返回 Byte 对象的读写指针的当前位置（以字节为单位）。下一次调用读取方法时将在此位置开始读取，或者下一次调用写入方法时将在此位置开始写入。
     */
    public get pos(): number {
        return this._pos;
    }

    public set pos(value: number) {
        this._pos = value;
    }

    /**
     * 可从字节流的当前位置到末尾读取的数据的字节数。
     */
    public get bytesAvailable(): number {
        return this._length - this._pos;
    }

    /**
     * <p>保证该字节流的可用长度不小于 <code>lengthToEnsure</code> 参数指定的值。</p>
     * @param	lengthToEnsure	指定的长度。
     */
    protected _ensureWrite(lengthToEnsure: number): void {
        if (this._length < lengthToEnsure) {
            this._length = lengthToEnsure;
        }
        if (this._allocated_ < lengthToEnsure) {
            this.length = lengthToEnsure;
        }
    }

    /**重置缓冲区大小 */
    private resizeBuffer(len: number): void {
        try {
            const newByteView = new Uint8Array(len);
            if (this._u8d) {
                if (this._u8d.length <= len) {
                    newByteView.set(this._u8d);
                }
                else {
                    newByteView.set(this._u8d.subarray(0, len));
                }
            }
            this._u8d = newByteView;
            this._dataView = new DataView(newByteView.buffer);
        }
        catch (err) {
            throw "Invalid typed array length:" + len;
        }
    }

    /**
     * 读取bool
     * @returns 
     */
    public readBool(): boolean {
        return this.readUint8() === 1;
    }

    /**
    * 写入bool
    * @returns 
    */
    public writeBool(v: boolean): void {
        this.writeUint8(v ? 1 : 0);
    }

    /**从字节流中读取带符号的字节*/
    public readInt8(): number {
        if (this._pos + 1 > this._length) {
            throw "readByte error - Out of bounds pos = " + this._pos + ", length = " + this._length + ".";
        }
        return this._dataView.getInt8(this._pos++);
    }

    /**
     * 在字节流中写入一个字节
     * @param value 
     */
    public writeInt8(value: number): void {
        this._ensureWrite(this._pos + 1);
        this._dataView.setInt8(this._pos, value);
        this._pos += 1;
    }

    /**
     * 从字节流的当前字节偏移量位置处读取一个 Uint8 值。
     * @return Uint8 值。
     */
    public readUint8(): number {
        if (this._pos + 1 > this._length) {
            throw "getUint8 error - Out of bounds pos = " + this._pos + ", length = " + this._length + ".";
        }
        return this._u8d[this._pos++];
    }

    /**
     * 在字节流的当前字节偏移量位置处写入指定的 Uint8 值。
     * @param	value	需要写入的 Uint8 值。
     */
    public writeUint8(value: number): void {
        this._ensureWrite(this._pos + 1);
        this._dataView.setUint8(this._pos, value);
        this._pos++;
    }

    /**
     * 从字节流的当前字节偏移量位置处读取一个 Int16 值
     * @return Int16 值。
     */
    public readInt16(): number {
        if (this._pos + 2 > this._length) {
            throw "getInt16 error - Out of bounds pos = " + this._pos + ", length = " + this._length + ".";
        }
        const v = this._dataView.getInt16(this._pos, this._little);
        this._pos += 2;
        return v;
    }

    /**
     * 在字节流的当前字节偏移量位置处写入指定的 Int16 值
     * @param value 
     */
    public writeInt16(value: number): void {
        this._ensureWrite(this._pos + 2);
        this._dataView.setInt16(this._pos, value, this._little);
        this._pos += 2;
    }

    /**
     * 从字节流的当前字节偏移量位置处读取一个 Uint16 值。
     * @return Uint16 值。
     */
    public readUint16(): number {
        if (this._pos + 2 > this._length) {
            throw "getUint16 error - Out of bounds pos = " + this._pos + ", length = " + this._length + ".";
        }
        const v = this._dataView.getUint16(this._pos, this._little);
        this._pos += 2;
        return v;
    }

    /**
     * 在字节流的当前字节偏移量位置处写入指定的 Uint16 值。
     * @param	value	需要写入的Uint16 值。
     */
    public writeUint16(value: number): void {
        this._ensureWrite(this._pos + 2);
        this._dataView.setUint16(this._pos, value, this._little);
        this._pos += 2;
    }

    /**
     * 从字节流的当前字节偏移量位置处读取一个 Int32 值。
     * @return Int32 值。
     */
    public readInt32(): number {
        if (this._pos + 4 > this._length) {
            throw "getInt32 error - Out of bounds pos = " + this._pos + ", length = " + this._length + ".";
        }
        const float = this._dataView.getInt32(this._pos, this._little);
        this._pos += 4;
        return float;
    }

    /**
    * 在字节流的当前字节偏移量位置处写入指定的 Int32 值。
    * @param	value	需要写入的 Int32 值。
    */
    public writeInt32(value: number): void {
        this._ensureWrite(this._pos + 4);
        this._dataView.setInt32(this._pos, value, this._little);
        this._pos += 4;
    }

    /**
     * 从字节流的当前字节偏移量位置处读取一个 Uint32 值。
     * @return Uint32 值。
     */
    public readUint32(): number {
        if (this._pos + 4 > this._length) {
            throw "getUint32 error - Out of bounds pos = " + this._pos + ", length = " + this._length + ".";
        }
        const v = this._dataView.getUint32(this._pos, this._little);
        this._pos += 4;
        return v;
    }

    /**
     * 在字节流的当前字节偏移量位置处写入 Uint32 值。
     * @param	value	需要写入的 Uint32 值。
     */
    public writeUint32(value: number): void {
        this._ensureWrite(this._pos + 4);
        this._dataView.setUint32(this._pos, value, this._little);
        this._pos += 4;
    }

    /**
     * 从字节流的当前字节偏移位置处读取一个 IEEE 754 单精度（32 位）浮点数。
     * @return 单精度（32 位）浮点数。
     */
    public readFloat32(): number {
        if (this._pos + 4 > this._length) {
            throw "getFloat32 error - Out of bounds pos = " + this._pos + ", length = " + this._length + ".";
        }
        const v = this._dataView.getFloat32(this._pos, this._little);
        this._pos += 4;
        return v;
    }

    /**
     * 在字节流的当前字节偏移量位置处写入一个 IEEE 754 单精度（32 位）浮点数。
     * @param	value	单精度（32 位）浮点数。
     */
    public writeFloat32(value: number): void {
        this._ensureWrite(this._pos + 4);
        this._dataView.setFloat32(this._pos, value, this._little);
        this._pos += 4;
    }

    /**
    * 从字节流的当前字节偏移量位置处读取一个 IEEE 754 双精度（64 位）浮点数。
    * @return 双精度（64 位）浮点数。
    */
    public readFloat64(): number {
        if (this._pos + 8 > this._length) {
            throw "getFloat64 error - Out of bounds pos = " + this._pos + ", length = " + this._length + ".";
        }
        const v = this._dataView.getFloat64(this._pos, this._little);
        this._pos += 8;
        return v;
    }

    /**
     * 在字节流的当前字节偏移量位置处写入一个 IEEE 754 双精度（64 位）浮点数。
     * @param	value	双精度（64 位）浮点数。
     */
    public writeFloat64(value: number): void {
        this._ensureWrite(this._pos + 8);
        this._dataView.setFloat64(this._pos, value, this._little);
        this._pos += 8;
    }

    /**读取long*/
    public readLong(save?: Long): Long {
        if (this._pos + 8 > this._length) {
            throw "readLong error - Out of bounds pos = " + this._pos + ", length = " + this._length + ".";
        }
        const bytes = Byte.bytesBuffer;
        for (let i = 0; i < 8; i++) {
            bytes[i] = this.readInt8();
        }
        const highBits = ((bytes[0] & 0xff) << 24) | ((bytes[1] & 0xff) << 16) | ((bytes[2] & 0xff) << 8) | ((bytes[3] & 0xff));
        const lowBits = ((bytes[4] & 0xff) << 24) | ((bytes[5] & 0xff) << 16) | ((bytes[6] & 0xff) << 8) | ((bytes[7] & 0xff));
        return Long.fromBits(lowBits, highBits, false, save);
    }

    /**写入long*/
    public writeLong(long: Long): void {
        const bytes = Byte.bytesBuffer;
        long.toBytes(bytes);
        this._ensureWrite(this._pos + 8);
        for (let i = 0; i < 8; i++) {
            this.writeInt8(bytes[i]);
        }
    }

    /**读取long并转换为number*/
    public readLongNumber(): number {
        return this.readLong(Byte.longBuffer).toNumber();
    }

    /**写入long*/
    public writeLongNumber(longv: number): void {
        this.writeLong(Long.fromNumber(longv, false, Byte.longBuffer));
    }

    /**
     * <p>常用于解析固定格式的字节流。</p>
     * <p>先从字节流的当前字节偏移位置处读取一个 <code>Uint16</code> 值，然后以此值为长度，读取此长度的字符串。</p>
     * @return 读取的字符串。
     */
    public readString(): string {
        const len = this.readUint16();
        const maxIdx = this._pos + len;
        const f = String.fromCharCode;
        const u = this._u8d;
        const strs: any[] = [];

        let wIdx = 0;
        let rIdx = this._pos;

        strs.length = 1024;

        while (rIdx < maxIdx) {
            const c = u[rIdx++];
            if (c < 0x80) {
                if (c != 0) {
                    strs[wIdx++] = f(c);
                }
            }
            else if (c < 0xE0) {
                strs[wIdx++] = f(((c & 0x3F) << 6) | (u[rIdx++] & 0x7F));
            }
            else if (c < 0xF0) {
                const c2 = u[rIdx++];
                strs[wIdx++] = f(((c & 0x1F) << 12) | ((c2 & 0x7F) << 6) | (u[rIdx++] & 0x7F));
            }
            else {
                const c2 = u[rIdx++];
                const c3 = u[rIdx++];
                const _code = ((c & 0x0F) << 18) | ((c2 & 0x7F) << 12) | ((c3 & 0x7F) << 6) | (u[rIdx++] & 0x7F);
                if (_code >= 0x10000) {
                    const _offset = _code - 0x10000;
                    const _lead = 0xd800 | (_offset >> 10);
                    const _trail = 0xdc00 | (_offset & 0x3ff);
                    strs[wIdx++] = f(_lead);
                    strs[wIdx++] = f(_trail);
                }
                else {
                    strs[wIdx++] = f(_code);
                }
            }
        }

        this._pos = rIdx;
        strs.length = wIdx;

        return strs.join('');
    }

    /**
    * <p>将 UTF-8 字符串写入字节流。先写入以字节表示的 UTF-8 字符串长度（作为 16 位整数），然后写入表示字符串字符的字节。</p>
    * <p>对应的读取方法为： getUTFString 。</p>
    * @param	value 要写入的字符串值。
    */
    public writeString(value: string): void {
        const startPos = this.pos;
        this.writeUint16(1);

        value = value + '';
        for (let i = 0, sz = value.length; i < sz; i++) {
            const c = value.charCodeAt(i);
            if (c <= 0x7F) {
                this.writeInt8(c);
            }
            else if (c <= 0x7FF) {
                //优化为直接写入多个字节，而不必重复调用writeByte，免去额外的调用和逻辑开销。
                this._ensureWrite(this._pos + 2);
                this._u8d.set([0xC0 | (c >> 6), 0x80 | (c & 0x3F)], this._pos);
                this._pos += 2;
            }
            else if (c >= 0xD800 && c <= 0xDBFF) {
                i++;
                const c2 = value.charCodeAt(i);
                if (!isNaN(c2) && c2 >= 0xDC00 && c2 <= 0xDFFF) {
                    const _p1 = (c & 0x3FF) + 0x40;
                    const _p2 = c2 & 0x3FF;

                    const _b1 = 0xF0 | ((_p1 >> 8) & 0x3F);
                    const _b2 = 0x80 | ((_p1 >> 2) & 0x3F);
                    const _b3 = 0x80 | ((_p1 & 0x3) << 4) | ((_p2 >> 6) & 0xF);
                    const _b4 = 0x80 | (_p2 & 0x3F);

                    this._ensureWrite(this._pos + 4);
                    this._u8d.set([_b1, _b2, _b3, _b4], this._pos);
                    this._pos += 4;
                }
            }
            else if (c <= 0xFFFF) {
                this._ensureWrite(this._pos + 3);
                this._u8d.set([0xE0 | (c >> 12), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F)], this._pos);
                this._pos += 3;
            }
            else {
                this._ensureWrite(this._pos + 4);
                this._u8d.set([0xF0 | (c >> 18), 0x80 | ((c >> 12) & 0x3F), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F)], this._pos);
                this._pos += 4;
            }
        }

        const len = this._pos - startPos - 2;
        this._dataView.setUint16(startPos, len, this._little);
    }

    /**
     * 读取ArrayBuffer数据
     * @param	length
     * @return
     */
    public readArrayBuffer(length: number): ArrayBuffer {
        const rst = this._u8d.buffer.slice(this._pos, this._pos + length);
        this._pos += length;
        return rst;
    }

    /**
     * <p>将指定 arraybuffer 对象中的以 offset 为起始偏移量， length 为长度的字节序列写入字节流。</p>
     * <p>如果省略 length 参数，则使用默认长度 0，该方法将从 offset 开始写入整个缓冲区；如果还省略了 offset 参数，则写入整个缓冲区。</p>
     * <p>如果 offset 或 length 小于0，本函数将抛出异常。</p>
     * @param	arraybuffer	需要写入的 Arraybuffer 对象。
     * @param	offset		Arraybuffer 对象的索引的偏移量（以字节为单位）
     * @param	length		从 Arraybuffer 对象写入到 Byte 对象的长度（以字节为单位）
     */
    public writeArrayBuffer(arraybuffer: ArrayBuffer, offset = 0, length = arraybuffer.byteLength - offset): void {
        if (offset < 0 || length < 0) {
            throw "writeArrayBuffer error - Out of bounds pos = " + this._pos + ", length = " + this._length + ".";
        }
        this._ensureWrite(this._pos + length);
        const uint8array = new Uint8Array(arraybuffer);
        this._u8d.set(uint8array.subarray(offset, offset + length), this._pos);
        this._pos += length;
    }

    /**
     * 从字节流中 <code>start</code> 参数指定的位置开始，读取 <code>len</code> 参数指定的字节数的数据，用于创建一个 <code>Uint8Array</code> 对象并返回此对象。
     * @param	start	开始位置。
     * @param	len		需要读取的字节长度。如果要读取的长度超过可读取范围，则只返回可读范围内的值。
     * @return  读取的 Uint8Array 对象。
     */
    public readUint8Array(start: number, len: number): Uint8Array {
        let end = start + len;
        end = (end > this._length) ? this._length : end;
        const v = new Uint8Array(this._dataView.buffer.slice(start, end));
        this._pos = end;
        return v;
    }

    /**
     * 从字节流中 <code>start</code> 参数指定的位置开始，读取 <code>len</code> 参数指定的字节数的数据，用于创建一个 <code>Int16Array</code> 对象并返回此对象。
     * @param	start	开始读取的字节偏移量位置。
     * @param	len		需要读取的字节长度。如果要读取的长度超过可读取范围，则只返回可读范围内的值。
     * @return  读取的 Uint8Array 对象。
     */
    public readInt16Array(start: number, len: number): Int16Array {
        let end = start + len;
        end = (end > this._length) ? this._length : end;
        const v = new Int16Array(this._dataView.buffer.slice(start, end));
        this._pos = end;
        return v;
    }

    /**
        * 从字节流中 <code>start</code> 参数指定的位置开始，读取 <code>len</code> 参数指定的字节数的数据，用于创建一个 <code>Float32Array</code> 对象并返回此对象。
        * @param	start	开始位置。
        * @param	len		需要读取的字节长度。如果要读取的长度超过可读取范围，则只返回可读范围内的值。
        * @return  读取的 Float32Array 对象。
        */
    public readFloat32Array(start: number, len: number): Float32Array {
        let end = start + len;
        end = (end > this._length) ? this._length : end;
        const v = new Float32Array(this._dataView.buffer.slice(start, end));
        this._pos = end;
        return v;
    }
}