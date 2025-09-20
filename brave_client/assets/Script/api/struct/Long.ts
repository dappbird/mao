/**long类型 */
export class Long {
    /**低位 */
    private low: number;
    /**高位 */
    private high: number;
    /**是否有符号 */
    private unsigned: boolean;
    /**字符串值 */
    private stringv: string;
    /**数值值 */
    private numberv: number;

    private constructor(low: number, high: number, unsigned?: boolean) {
        this.low = low | 0;
        this.high = high | 0;
        this.unsigned = !!unsigned;
    }

    /**释放 */
    public destroy(): void {
        const list = Long.recoverLongs;
        if (list && list.indexOf(this) === -1) {
            list.push(this);
        }
    }

    /**转成int */
    public toInt(): number {
        return this.unsigned ? (this.low >>> 0) : this.low;
    }

    /**转成number */
    public toNumber(): number {
        if (this.numberv === undefined) {
            if (this.unsigned) {
                this.numberv = ((this.high >>> 0) * Long.TWO_PWR_32_DBL) + (this.low >>> 0);
            }
            else {
                this.numberv = this.high * Long.TWO_PWR_32_DBL + (this.low >>> 0);
            }
        }
        return this.numberv;
    }

    /**转成字符串 */
    public toString(radix?: number): string {
        if (this.stringv) {
            return this.stringv;
        }

        radix = radix || 10;
        if (radix < 2 || 36 < radix) {
            throw RangeError('radix');
        }

        if (this.isZero()) {
            return this.stringv = '0';
        }

        const l1 = Long.toStringTempLong1;
        const l2 = Long.toStringTempLong2;
        const l3 = Long.toStringTempLong3;
        const l4 = Long.toStringTempLong4;
        const l5 = Long.toStringTempLong5;

        //需要保证递归调用不出错
        if (this.isNegative()) {
            if (this.equals(Long.MIN_VALUE)) {
                const radixLong = Long.fromNumber(radix, undefined, l1);
                const div = this.div(radixLong, l2);
                const rem1 = div.mul(radixLong, l3);
                const rem2 = rem1.sub(this, l4);
                const strv = rem2.toInt().toString(radix);
                this.stringv = div.clone(l5).toString(radix) + strv;
                return this.stringv;
            }
            else {
                this.stringv = '-' + this.negate().toString(radix);
                return this.stringv;
            }
        }

        const radixToPower = Long.fromNumber(Math.pow(radix, 6), this.unsigned, l1);
        let rem = this.clone(l2);
        let result = '';

        while (true) {
            const remDiv = rem.div(radixToPower, l3);
            const intval = rem.sub(remDiv.mul(radixToPower, l4), l5).toInt() >>> 0;
            let digits = intval.toString(radix);
            rem = remDiv.clone(l2);
            if (rem.isZero()) {
                this.stringv = digits + result;
                return this.stringv;
            }
            else {
                while (digits.length < 6) {
                    digits = '0' + digits;
                }
                result = '' + digits + result;
            }
        }
    }

    /**获取高位 */
    public getHighBits(): number {
        return this.high;
    }

    /**获取无符号高位 */
    public getHighBitsUnsigned(): number {
        return this.high >>> 0;
    }

    /**获取低位 */
    public getLowBits(): number {
        return this.low;
    }

    /**获取无符号低位 */
    public getLowBitsUnsigned(): number {
        return this.low >>> 0;
    }

    /**获取有几位 */
    public getNumBitsAbs(): number {

        if (this.isNegative()) {
            return this.equals(Long.MIN_VALUE) ? 64 : this.negate(Long.numBitsAbsTempLong).getNumBitsAbs();
        }

        const val = (this.high != 0) ? this.high : this.low;
        let bit = 31;
        for (; bit > 0; bit--) {
            if ((val & (1 << bit)) != 0) {
                break;
            }
        }
        return (this.high != 0) ? (bit + 33) : (bit + 1);
    }

    /**是否为0 */
    public isZero(): boolean {
        return this.high === 0 && this.low === 0;
    }

    /**正数 */
    public isPositive(): boolean {
        return this.unsigned || this.high >= 0;
    }

    /**负数 */
    public isNegative(): boolean {
        return !this.unsigned && this.high < 0;
    }

    /**奇数 */
    public isOdd(): boolean {
        return (this.low & 1) === 1;
    }

    /**偶数 */
    public isEven(): boolean {
        return (this.low & 1) === 0;
    }

    /**等于 */
    public equals(other: any): boolean {
        if (other === undefined || other === null) {
            return false;
        }

        if (!Long.isLong(other)) {
            other = Long.fromAny(other, Long.equalTempLong);
        }
        if (this.unsigned !== other.unsigned
            && (this.high >>> 31) === 1
            && (other.high >>> 31) === 1) {
            return false;
        }
        else {
            return this.high === other.high && this.low === other.low;
        }
    }

    /**比较 */
    private compare(other: any): number {
        if (!Long.isLong(other)) {
            other = Long.fromAny(other, Long.compareTempLong1);
        }
        if (this.equals(other)) {
            return 0;
        }

        const thisNeg = this.isNegative();
        const otherNeg = other.isNegative();

        if (thisNeg && !otherNeg) {
            return -1;
        }
        if (!thisNeg && otherNeg) {
            return 1;
        }
        if (!this.unsigned) {
            return this.sub(other, Long.compareTempLong2).isNegative() ? -1 : 1;
        }
        else {
            return (other.high >>> 0) > (this.high >>> 0) || (other.high === this.high && (other.low >>> 0) > (this.low >>> 0)) ? -1 : 1;
        }
    }

    /**小于 */
    public lessThan(other: any): boolean {
        return this.compare(other) < 0;
    }

    /**小于等于 */
    public lessThanOrEqual(other: any): boolean {
        return this.compare(other) <= 0;
    }

    /**大于 */
    public greaterThan(other: any): boolean {
        return this.compare(other) > 0;
    }

    /**大于等于 */
    public greaterThanOrEqual(other: any): boolean {
        return this.compare(other) >= 0;
    }

    /**取反 */
    public negate(save?: Long) {
        if (!this.unsigned && this.equals(Long.MIN_VALUE)) {
            return save ? Long.MIN_VALUE.clone(save) : Long.MIN_VALUE;
        }
        else {
            return this.not(Long.negateTempLong).add(Long.ONE, save);
        }
    }

    /**加 */
    public add(addend: any, save?: Long): Long {
        if (!Long.isLong(addend)) {
            addend = Long.fromAny(addend, Long.addTempLong);
        }

        // Divide each number into 4 chunks of 16 bits, and then sum the chunks.
        const a48 = this.high >>> 16;
        const a32 = this.high & 0xFFFF;
        const a16 = this.low >>> 16;
        const a00 = this.low & 0xFFFF;

        const b48 = addend.high >>> 16;
        const b32 = addend.high & 0xFFFF;
        const b16 = addend.low >>> 16;
        const b00 = addend.low & 0xFFFF;

        let c48 = 0, c32 = 0, c16 = 0, c00 = 0;
        c00 += a00 + b00;
        c16 += c00 >>> 16;
        c00 &= 0xFFFF;
        c16 += a16 + b16;
        c32 += c16 >>> 16;
        c16 &= 0xFFFF;
        c32 += a32 + b32;
        c48 += c32 >>> 16;
        c32 &= 0xFFFF;
        c48 += a48 + b48;
        c48 &= 0xFFFF;

        return Long.fromBits((c16 << 16) | c00, (c48 << 16) | c32, this.unsigned, save);
    }

    /**减 */
    public sub(subtrahend: any, save?: Long): Long {
        if (!Long.isLong(subtrahend)) {
            subtrahend = Long.fromAny(subtrahend, Long.subTempLong1);
        }
        return this.add(subtrahend.negate(Long.subTempLong2), save);
    }

    /**乘 */
    public mul(pmultiplier: any, save?: Long): Long {
        let long: Long;
        let multiplier: Long;
        const l1 = Long.mulTempLong1;

        do {
            if (this.isZero()) {
                long = Long.ZERO;
                break;
            }
            multiplier = Long.isLong(pmultiplier) ? pmultiplier : Long.fromAny(pmultiplier, l1);
            if (multiplier.isZero()) {
                long = Long.ZERO;
                break;
            }
            if (this.equals(Long.MIN_VALUE)) {
                long = multiplier.isOdd() ? Long.MIN_VALUE : Long.ZERO;
                break;
            }
            if (multiplier.equals(Long.MIN_VALUE)) {
                long = this.isOdd() ? Long.MIN_VALUE : Long.ZERO;
                break;
            }
        } while (false);

        //有确定结果的直接返回
        if (long) {
            return (save && save !== long) ? long.clone(save) : long;
        }

        //处理负数
        const l2 = Long.mulTempLong2;
        const l3 = Long.mulTempLong3;
        if (this.isNegative()) {
            if (multiplier.isNegative()) {
                return this.negate(l2).mul(multiplier.negate(l3), save);
            }
            else {
                return this.negate(l2).mul(multiplier, l3).negate(save);
            }
        }
        else if (multiplier.isNegative()) {
            return multiplier.negate(l2).mul(this, l3).negate(save);
        }

        //肯定不会递归的直接计算
        if (this.lessThan(Long.TWO_PWR_24) && multiplier.lessThan(Long.TWO_PWR_24)) {
            return Long.fromNumber(this.toNumber() * multiplier.toNumber(), this.unsigned, save);
        }

        const a48 = this.high >>> 16;
        const a32 = this.high & 0xFFFF;
        const a16 = this.low >>> 16;
        const a00 = this.low & 0xFFFF;

        const b48 = multiplier.high >>> 16;
        const b32 = multiplier.high & 0xFFFF;
        const b16 = multiplier.low >>> 16;
        const b00 = multiplier.low & 0xFFFF;

        let c48 = 0, c32 = 0, c16 = 0, c00 = 0;
        c00 += a00 * b00;
        c16 += c00 >>> 16;
        c00 &= 0xFFFF;
        c16 += a16 * b00;
        c32 += c16 >>> 16;
        c16 &= 0xFFFF;
        c16 += a00 * b16;
        c32 += c16 >>> 16;
        c16 &= 0xFFFF;
        c32 += a32 * b00;
        c48 += c32 >>> 16;
        c32 &= 0xFFFF;
        c32 += a16 * b16;
        c48 += c32 >>> 16;
        c32 &= 0xFFFF;
        c32 += a00 * b32;
        c48 += c32 >>> 16;
        c32 &= 0xFFFF;
        c48 += a48 * b00 + a32 * b16 + a16 * b32 + a00 * b48;
        c48 &= 0xFFFF;

        return Long.fromBits((c16 << 16) | c00, (c48 << 16) | c32, this.unsigned, save);
    }

    /**除 */
    public div(pdivisor: any, save?: Long): Long {
        const l1 = Long.divTempLong1;
        let divisor: Long = Long.isLong(pdivisor) ? pdivisor.clone(l1) : Long.fromAny(pdivisor, l1);
        if (divisor.isZero()) {
            throw Error('division by zero');
        }
        if (this.isZero()) {
            const r = this.unsigned ? Long.UZERO : Long.ZERO;
            return (save && save !== r) ? r.clone(save) : r;
        }

        let res: Long;

        if (this.unsigned) {
            if (!divisor.unsigned) {
                divisor = divisor.toUnsigned(l1);
            }
            if (divisor.greaterThan(this)) {
                const r = Long.UZERO;
                return (save && save !== r) ? r.clone(save) : r;
            }
            if (divisor.greaterThan(this.shiftRightUnsigned(1, Long.divTempLong2))) {
                const r = Long.UONE;
                return (save && save !== r) ? r.clone(save) : r;
            }
            res = Long.UZERO;
        }
        else {

            const l2 = Long.divTempLong2;
            const l3 = Long.divTempLong3;

            if (this.equals(Long.MIN_VALUE)) {
                if (divisor.equals(Long.ONE) || divisor.equals(Long.NEG_ONE)) {
                    const r = Long.MIN_VALUE;
                    return (save && save !== r) ? r.clone(save) : r;
                }
                if (divisor.equals(Long.MIN_VALUE)) {
                    const r = Long.ONE;
                    return (save && save !== r) ? r.clone(save) : r;
                }

                this.shiftRight(1, l2);
                l2.div(divisor, l2);
                l2.shiftLeft(1, l2);
                if (l2.equals(Long.ZERO)) {
                    const r = divisor.isNegative() ? Long.ONE : Long.NEG_ONE;
                    return (save && save !== r) ? r.clone(save) : r;
                }
                else {
                    divisor.mul(l2, l3);
                    this.sub(l3, l3);
                    l3.div(divisor, l3);
                    return l2.add(l3, save);
                }
            }
            else if (divisor.equals(Long.MIN_VALUE)) {
                const r = this.unsigned ? Long.UZERO : Long.ZERO;
                return (save && save !== r) ? r.clone(save) : r;
            }

            if (this.isNegative()) {
                if (divisor.isNegative()) {
                    return this.negate(l2).div(divisor.negate(l3), save);
                }
                else {
                    return this.negate(l2).div(divisor, l3).negate(save);
                }
            }
            else if (divisor.isNegative()) {
                return this.div(divisor.negate(l2), l3).negate(save);
            }

            res = Long.ZERO;
        }

        {
            let rem: Long = this;
            const l2 = Long.divTempLong2;
            const l3 = Long.divTempLong3;
            const l4 = Long.divTempLong4;
            const l5 = Long.divTempLong5;

            while (rem.greaterThanOrEqual(divisor)) {
                let approx2 = Math.max(1, Math.floor(rem.toNumber() / divisor.toNumber()));
                const log2 = Math.ceil(Math.log(approx2) / Math.LN2);
                const delta = (log2 <= 48) ? 1 : Math.pow(2, log2 - 48);
                let approxRes = Long.fromNumber(approx2, undefined, l2);
                let approxRem = approxRes.mul(divisor, l3);

                while (approxRem.isNegative() || approxRem.greaterThan(rem)) {
                    approx2 -= delta;
                    approxRes = Long.fromNumber(approx2, this.unsigned, l2);
                    approxRem = approxRes.mul(divisor, l3);
                }

                if (approxRes.isZero()) {
                    approxRes = Long.ONE;
                }

                res = res.add(approxRes, l4);
                rem = rem.sub(approxRem, l5);
            }

            return (save && save !== res) ? res.clone(save) : res;
        }
    }

    /**求模 */
    public mod(pdivisor: any, save?: Long): Long {
        const l1 = Long.modTempLong1;
        const l2 = Long.modTempLong2;
        const divisor: Long = Long.isLong(pdivisor) ? pdivisor : Long.fromAny(pdivisor, l1);
        return this.sub(this.div(divisor, l2).mul(divisor, l2), save);
    }

    /**与 */
    public and(pother: any, save?: Long): Long {
        const other = Long.isLong(pother) ? pother : Long.fromAny(pother, Long.andTempLong);
        return Long.fromBits(this.low & other.low, this.high & other.high, this.unsigned, save);
    }

    /**或 */
    public or(pother: any, save?: Long): Long {
        const other = Long.isLong(pother) ? pother : Long.fromAny(pother, Long.orTempLong);
        return Long.fromBits(this.low | other.low, this.high | other.high, this.unsigned, save);
    }

    /**非 */
    public not(save?: Long): Long {
        return Long.fromBits(~this.low, ~this.high, this.unsigned, save);
    }

    /**异或 */
    public xor(pother: any, save?: Long): Long {
        const other = Long.isLong(pother) ? pother : Long.fromAny(pother, Long.xorTempLong);
        return Long.fromBits(this.low ^ other.low, this.high ^ other.high, this.unsigned, save);
    }

    /**左移 */
    public shiftLeft(pnumBits: any, save?: Long): Long {
        let numBits: number = Long.isLong(pnumBits) ? pnumBits.toInt() : pnumBits;
        if ((numBits &= 63) === 0) {
            return (save && save !== this) ? this.clone(save) : this;
        }
        else if (numBits < 32) {
            return Long.fromBits(this.low << numBits, (this.high << numBits) | (this.low >>> (32 - numBits)), this.unsigned, save);
        }
        else {
            return Long.fromBits(0, this.low << (numBits - 32), this.unsigned, save);
        }
    }

    /**右移 */
    public shiftRight(pnumBits: any, save?: Long): Long {
        let numBits: number = Long.isLong(pnumBits) ? pnumBits.toInt() : pnumBits;
        if ((numBits &= 63) === 0) {
            return (save && save !== this) ? this.clone(save) : this;
        }
        else if (numBits < 32) {
            return Long.fromBits((this.low >>> numBits) | (this.high << (32 - numBits)), this.high >> numBits, this.unsigned, save);
        }
        else {
            return Long.fromBits(this.high >> (numBits - 32), this.high >= 0 ? 0 : -1, this.unsigned, save);
        }
    }

    /**无符号右移 */
    public shiftRightUnsigned(pnumBits: any, save?: Long): Long {
        let numBits: number = Long.isLong(pnumBits) ? pnumBits.toInt() : pnumBits;
        numBits &= 63;
        if (numBits === 0) {
            return (save && save !== this) ? this.clone(save) : this;
        }
        else {
            const high = this.high;
            if (numBits < 32) {
                const low = this.low;
                return Long.fromBits((low >>> numBits) | (high << (32 - numBits)), high >>> numBits, this.unsigned, save);
            }
            else if (numBits === 32) {
                return Long.fromBits(high, 0, this.unsigned, save);
            }
            else {
                return Long.fromBits(high >>> (numBits - 32), 0, this.unsigned, save);
            }
        }
    }

    /**转成有符号 */
    public toSigned(save?: Long): Long {
        if (save) {
            if (!this.unsigned) {
                return this === save ? this : this.clone(save);
            }
            else {
                return Long.fromBits(this.low, this.high, false, save);
            }
        }
        else {
            return this.unsigned ? Long.fromBits(this.low, this.high, false) : this;
        }
    }

    /**转成无符号 */
    public toUnsigned(save?: Long): Long {
        if (save) {
            if (this.unsigned) {
                return this === save ? this : this.clone(save);
            }
            else {
                return Long.fromBits(this.low, this.high, true, save);
            }
        }
        else {
            return this.unsigned ? this : Long.fromBits(this.low, this.high, true);
        }
    }

    /**转成字节数组 */
    public toBytes(bytesArray?: number[], isLittleEndian?: boolean): number[] {
        return isLittleEndian ? this.toBytesLE(bytesArray) : this.toBytesBE(bytesArray);
    }

    /**转成小端字节数组 */
    public toBytesLE(bytesArray?: number[]): number[] {
        const hi = this.high;
        const lo = this.low;
        let idx = 0;
        bytesArray = bytesArray || [];
        bytesArray[idx++] = lo & 0xff;
        bytesArray[idx++] = (lo >>> 8) & 0xff;
        bytesArray[idx++] = (lo >>> 16) & 0xff;
        bytesArray[idx++] = (lo >>> 24) & 0xff;
        bytesArray[idx++] = hi & 0xff;
        bytesArray[idx++] = (hi >>> 8) & 0xff;
        bytesArray[idx++] = (hi >>> 16) & 0xff;
        bytesArray[idx++] = (hi >>> 24) & 0xff;
        return bytesArray;
    }

    /**转成大端字节数组 */
    public toBytesBE(bytesArray?: number[]): number[] {
        const hi = this.high;
        const lo = this.low;
        let idx = 0;
        bytesArray = bytesArray || [];
        bytesArray[idx++] = (hi >>> 24) & 0xff;
        bytesArray[idx++] = (hi >>> 16) & 0xff;
        bytesArray[idx++] = (hi >>> 8) & 0xff;
        bytesArray[idx++] = hi & 0xff;
        bytesArray[idx++] = (lo >>> 24) & 0xff;
        bytesArray[idx++] = (lo >>> 16) & 0xff;
        bytesArray[idx++] = (lo >>> 8) & 0xff;
        bytesArray[idx++] = lo & 0xff;
        return bytesArray;
    }

    /**克隆 */
    public clone(save?: Long): Long {
        if (save && save === this) {
            return this;
        }
        else {
            save = save || new Long(0, 0, false);
            save.low = this.low;
            save.high = this.high;
            save.unsigned = this.unsigned;
            save.stringv = this.stringv;
            save.numberv = this.numberv;
            return save;
        }
    }

    //加速用的临时变量
    private static readonly toStringTempLong1 = Long.fromBits(0, 0, false);
    private static readonly toStringTempLong2 = Long.fromBits(0, 0, false);
    private static readonly toStringTempLong3 = Long.fromBits(0, 0, false);
    private static readonly toStringTempLong4 = Long.fromBits(0, 0, false);
    private static readonly toStringTempLong5 = Long.fromBits(0, 0, false);

    private static readonly addTempLong = Long.fromBits(0, 0, false);
    private static readonly xorTempLong = Long.fromBits(0, 0, false);
    private static readonly orTempLong = Long.fromBits(0, 0, false);
    private static readonly andTempLong = Long.fromBits(0, 0, false);
    private static readonly modTempLong1 = Long.fromBits(0, 0, false);
    private static readonly modTempLong2 = Long.fromBits(0, 0, false);
    private static readonly subTempLong1 = Long.fromBits(0, 0, false);
    private static readonly subTempLong2 = Long.fromBits(0, 0, false);
    private static readonly numBitsAbsTempLong = Long.fromBits(0, 0, false);
    private static readonly equalTempLong = Long.fromBits(0, 0, false);
    private static readonly compareTempLong1 = Long.fromBits(0, 0, false);
    private static readonly compareTempLong2 = Long.fromBits(0, 0, false);
    private static readonly negateTempLong = Long.fromBits(0, 0, false);
    private static readonly mulTempLong1 = Long.fromBits(0, 0, false);
    private static readonly mulTempLong2 = Long.fromBits(0, 0, false);
    private static readonly mulTempLong3 = Long.fromBits(0, 0, false);

    private static readonly divTempLong1 = Long.fromBits(0, 0, false);
    private static readonly divTempLong2 = Long.fromBits(0, 0, false);
    private static readonly divTempLong3 = Long.fromBits(0, 0, false);
    private static readonly divTempLong4 = Long.fromBits(0, 0, false);
    private static readonly divTempLong5 = Long.fromBits(0, 0, false);

    private static readonly fromNumberTempLong = Long.fromBits(0, 0, false);
    private static readonly fromStringTempLong1 = Long.fromBits(0, 0, false);
    private static readonly fromStringTempLong2 = Long.fromBits(0, 0, false);
    private static readonly fromStringTempLong3 = Long.fromBits(0, 0, false);
    private static readonly fromStringTempLong4 = Long.fromBits(0, 0, false);

    /**回收利用的Long */
    private static recoverLongs: Long[] = [];

    /**是否是long类型 */
    public static isLong(val: any): boolean {
        return val instanceof Long;   // return (typeof (val) === "object") && (val.constructor == MyLong);
    }

    /**转成number */
    public static toLongNumber(low: number, high: number, unsigned?: boolean): number {
        if (unsigned) {
            return ((high >>> 0) * Long.TWO_PWR_32_DBL) + (low >>> 0);
        }
        else {
            return high * Long.TWO_PWR_32_DBL + (low >>> 0);
        }
    }

    /**从Int创建 */
    public static fromInt(value: number, unsigned: boolean, save?: Long): Long {
        let obj: Long;
        let cachedObj: Long;
        let cache: boolean;

        if (unsigned) {
            value >>>= 0;
            if (cache = (0 <= value && value < 256)) {
                cachedObj = Long.UINT_CACHE[value];
                if (cachedObj) {
                    return (save && save !== cachedObj) ? cachedObj.clone(save) : cachedObj;
                }
            }
            obj = Long.fromBits(value, (value | 0) < 0 ? -1 : 0, true, save);
            if (cache && !save) {
                Long.UINT_CACHE[value] = obj;
            }
            return obj;
        }
        else {
            value |= 0;
            if (cache = (-128 <= value && value < 128)) {
                cachedObj = Long.INT_CACHE[value];
                if (cachedObj) {
                    return (save && save !== cachedObj) ? cachedObj.clone(save) : cachedObj;
                }
            }
            obj = Long.fromBits(value, value < 0 ? -1 : 0, false, save);
            if (cache && !save) {
                Long.INT_CACHE[value] = obj;
            }
            return obj;
        }
    }

    /**从number创建 */
    public static fromNumber(value: number, unsigned?: boolean, save?: Long): Long {
        let r: Long;

        do {
            if (isNaN(value) || !isFinite(value)) {
                r = unsigned ? Long.UZERO : Long.ZERO;
                break;
            }
            if (unsigned) {
                if (value < 0) {
                    r = Long.UZERO;
                    break;
                }
                if (value >= Long.TWO_PWR_64_DBL) {
                    r = Long.MAX_UNSIGNED_VALUE;
                    break;
                }
            }
            else {
                if (value <= -Long.TWO_PWR_63_DBL) {
                    r = Long.MIN_VALUE;
                    break;
                }
                if (value + 1 >= Long.TWO_PWR_63_DBL) {
                    r = Long.MAX_VALUE;
                    break;
                }
            }
            if (value < 0) {
                r = Long.fromNumber(-value, unsigned, Long.fromNumberTempLong).negate(save);
                break;
            }
            else {
                r = Long.fromBits((value % Long.TWO_PWR_32_DBL) | 0, (value / Long.TWO_PWR_32_DBL) | 0, unsigned, save);
                break;
            }
        } while (false);

        return (save && save !== r) ? r.clone(save) : r;
    }

    /**由字符串生成 */
    public static fromString(str: string, unsigned?: boolean, radix?: number, save?: Long): Long {
        if (str.length === 0) {
            throw Error('empty string');
        }
        if (str === "NaN" || str === "Infinity" || str === "+Infinity" || str === "-Infinity") {
            return (save && save !== Long.ZERO) ? Long.ZERO.clone(save) : Long.ZERO;
        }

        if (typeof unsigned === 'number') {
            radix = unsigned;
            unsigned = false;
        } else {
            unsigned = !!unsigned;
        }

        radix = radix || 10;
        if (radix < 2 || 36 < radix) {
            throw RangeError('radix');
        }

        const p = str.indexOf('-');
        if (p > 0) {
            throw Error('interior hyphen');
        }
        else if (p === 0) {
            return Long.fromString(str.substring(1), unsigned, radix, Long.fromStringTempLong1).negate(save);
        }

        const radixToPower = Long.fromNumber(Math.pow(radix, 8), undefined, Long.fromStringTempLong1);
        const result = Long.ZERO.clone(Long.fromStringTempLong2);
        for (let i = 0; i < str.length; i += 8) {
            const size = Math.min(8, str.length - i);
            const value = parseInt(str.substring(i, i + size), radix);
            if (size < 8) {
                const power = Long.fromNumber(Math.pow(radix, size), undefined, Long.fromStringTempLong3);
                result.mul(power, result);
                result.add(Long.fromNumber(value, undefined, Long.fromStringTempLong4), result);
            }
            else {
                result.mul(radixToPower, result);
                result.add(Long.fromNumber(value), result);
            }
        }

        result.unsigned = unsigned;
        return result.clone(save);
    }

    /**从对象创建 */
    public static fromAny(val: any, save?: Long): Long {
        if (val === null || val === undefined) {
            return Long.ZERO;
        }
        if (val instanceof Long) {
            return val.clone(save);
        }
        if (typeof val === 'number') {
            return Long.fromNumber(val, false, save);
        }
        if (typeof val === 'string') {
            return Long.fromString(val, undefined, undefined, save);
        }
        if (val.lo !== undefined && val.hi !== undefined) {  //为了兼容protobuf
            return Long.fromBits(val.lo, val.hi, false, save);
        }
        else {
            return Long.fromBits(val.lo, val.hi, val.unsigned, save);
        }
    }

    /**创建接口 */
    public static fromBits(lowBits: number, highBits: number, unsigned: boolean, save?: Long): Long {
        //指定了存储位置
        if (save) {
            save.low = lowBits;
            save.high = highBits;
            save.unsigned = unsigned;
            save.stringv = undefined;
            save.numberv = undefined;
            return save;
        }

        //从空闲列表拿
        const list = this.recoverLongs;
        if (list && list.length > 0) {
            const l = list.pop();
            l.low = lowBits;
            l.high = highBits;
            l.unsigned = unsigned;
            l.stringv = undefined;
            l.numberv = undefined;
            return l;
        }

        //只能新产生了
        return new Long(lowBits, highBits, unsigned);
    }

    /**是否相等 */
    public static longEquals(v1: Long, v2: Long): boolean {
        return v1 && v2 && v1.equals(v2);
    }

    private static INT_CACHE = {};
    private static UINT_CACHE = {};
    private static readonly TWO_PWR_16_DBL = 1 << 16;
    private static readonly TWO_PWR_24_DBL = 1 << 24;
    private static readonly TWO_PWR_32_DBL = Long.TWO_PWR_16_DBL * Long.TWO_PWR_16_DBL;
    private static readonly TWO_PWR_64_DBL = Long.TWO_PWR_32_DBL * Long.TWO_PWR_32_DBL;
    private static readonly TWO_PWR_63_DBL = Long.TWO_PWR_64_DBL / 2;
    private static readonly TWO_PWR_24 = Long.fromInt(Long.TWO_PWR_24_DBL, false);

    public static readonly ZERO = Long.fromInt(0, false);
    public static readonly UZERO = Long.fromInt(0, true);
    public static readonly ONE = Long.fromInt(1, false);
    public static readonly UONE = Long.fromInt(1, true);
    public static readonly NEG_ONE = Long.fromInt(-1, false);
    public static readonly MAX_VALUE = Long.fromBits(0xFFFFFFFF | 0, 0x7FFFFFFF | 0, false);
    public static readonly MAX_UNSIGNED_VALUE = Long.fromBits(0xFFFFFFFF | 0, 0xFFFFFFFF | 0, true);
    public static readonly MIN_VALUE = Long.fromBits(0, 0x80000000 | 0, false);
}