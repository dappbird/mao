
/**大整数 */
export class BigInt {
    /**长度 */
    private len: number;
    /**正数 */
    private sign: boolean;
    /**各位值 */
    private digits: number[];

    constructor(len: number, sign?: boolean) {
        this.sign = (sign ? true : false);
        this.len = len;
        this.digits = new Array<number>(len);
        for (let i = 0; i < len; i++) {
            this.digits[i] = 0;
        }
    }

    /**转成字符串 */
    public toString(base?: number): string {
        let len = this.len;
        if (len === 0) {
            return "0";
        }
        if (len === 1 && !this.digits[0]) {
            return "0";
        }

        let j = 0;
        let hbase = 0;

        if (!base) {
            base = 10;
        }
        switch (base) {
            default:
                j = Math.floor((2 * 8 * len * 241) / 800) + 2;
                hbase = 10000;
                break;

            case 16:
                j = Math.floor((2 * 8 * len) / 4) + 2;
                hbase = 0x10000;
                break;

            case 8:
                j = (2 * 8 * len) + 2;
                hbase = 0O10000;
                break;

            case 2:
                j = (2 * 8 * len) + 2;
                hbase = 0O20;
                break;
        }

        let ds = this.clone().digits;
        let resultStr = "";

        while (len && j) {
            let k = len;
            let num = 0;

            while (k--) {
                num = (num << 16) + ds[k];
                if (num < 0) {
                    num += 0x100000000;
                }
                ds[k] = Math.floor(num / hbase);
                num %= hbase;
            }

            if (ds[len - 1] == 0) {
                len--;
            }

            k = 4;
            while (k--) {
                let c = (num % base);
                resultStr = "0123456789abcdef".charAt(c) + resultStr;
                --j;
                num = Math.floor(num / base);
                if (len == 0 && num == 0) {
                    break;
                }
            }
        }

        len = 0;
        while (len < resultStr.length && resultStr.charAt(len) == "0") {
            len++;
        }
        if (len) {
            resultStr = resultStr.substring(len, resultStr.length);
        }
        if (!this.sign) {
            resultStr = "-" + resultStr;
        }
        return resultStr;
    }

    /**取数值 */
    public toNumber(): number {
        let result = 0;
        let len = this.len;
        let ds = this.digits;

        while (len--) {
            result = ds[len] + 0x10000 * result;
        }
        if (!this.sign) {
            result = -result;
        }
        return result;
    }

    /**拷贝 */
    public clone(): BigInt {
        let n = new BigInt(this.len, this.sign);
        for (let i = 0; i < this.len; i++) {
            n.digits[i] = this.digits[i];
        }
        return n;
    }

    /**去除无效位 */
    public norm(): BigInt {
        let len = this.len;
        let ds = this.digits;
        while (len-- && !ds[len]);
        this.len = len + 1;
        return this;
    }

    /**负数 */
    public uminus(): BigInt {
        let z = this.clone();
        z.sign = !z.sign;
        return z.norm();
    }

    /**从数值构建大数 */
    public static fromInt(n: number): BigInt {
        let sign = n >= 0;
        if (!sign) {
            n = -n;
        }
        n &= 0x7fffffff;

        let big: BigInt;
        if (n <= 0xffff) {
            big = new BigInt(1, true);
            big.digits[0] = n;
        }
        else {
            big = new BigInt(2, true);
            big.digits[0] = (n & 0xffff);
            big.digits[1] = ((n >> 16) & 0xffff);
        }
        return big;
    }

    /**从数值构建大数 */
    public static fromString(str: string, base?: number): BigInt {
        let strIndex = 0;
        let sign = true;
        let blen = 1;

        str += "@";

        if (str.charAt(strIndex) === "+") {
            strIndex++;
        }
        else if (str.charAt(strIndex) === "-") {
            strIndex++;
            sign = false;
        }

        if (str.charAt(strIndex) === "@") {
            return;
        }

        //计算进制
        if (!base) {
            if (str.charAt(strIndex) === "0") {
                let c = str.charAt(strIndex + 1);
                if (c === "x" || c === "X") {
                    base = 16;
                }
                else if (c === "b" || c === "B") {
                    base = 2;
                }
                else {
                    base = 8;
                }
            }
            else {
                base = 10;
            }
        }

        let len = 0;
        if (base === 8) {
            while (str.charAt(strIndex) === "0") {
                strIndex++;
            }
            len = 3 * (str.length - strIndex);
        }
        else {			// base == 10, 2 or 16
            if (base === 16 && str.charAt(strIndex) === '0' && (str.charAt(strIndex + 1) === "x" || str.charAt(strIndex + 1) === "X")) {
                strIndex += 2;
            }
            if (base === 2 && str.charAt(strIndex) === '0' && (str.charAt(strIndex + 1) === "b" || str.charAt(strIndex + 1) === "B")) {
                strIndex += 2;
            }
            while (str.charAt(strIndex) === "0") {
                strIndex++;
            }
            if (str.charAt(strIndex) === "@") {
                strIndex--;
            }
            len = 4 * (str.length - strIndex);
        }
        len = (len >> 4) + 1;

        let z = new BigInt(len, sign);
        let zds = z.digits;

        while (true) {
            let ch = str.charAt(strIndex++);
            if (ch === "@") {
                break;
            }

            let c = 0;
            switch (ch) {
                case '0': c = 0; break;
                case '1': c = 1; break;
                case '2': c = 2; break;
                case '3': c = 3; break;
                case '4': c = 4; break;
                case '5': c = 5; break;
                case '6': c = 6; break;
                case '7': c = 7; break;
                case '8': c = 8; break;
                case '9': c = 9; break;
                case 'a': case 'A': c = 10; break;
                case 'b': case 'B': c = 11; break;
                case 'c': case 'C': c = 12; break;
                case 'd': case 'D': c = 13; break;
                case 'e': case 'E': c = 14; break;
                case 'f': case 'F': c = 15; break;
                default:
                    c = base;
                    break;
            }
            if (c >= base) {
                break;
            }

            let i = 0;
            let num = c;
            while (true) {
                while (i < blen) {
                    num += zds[i] * base;
                    zds[i++] = (num & 0xffff);
                    num >>>= 16;
                }
                if (num) {
                    blen++;
                    continue;
                }
                break;
            }
        }

        return z.norm();
    }

    /**从任何数据类型构建大数 */
    public static fromAny(x: any): BigInt {
        let xtpe = typeof (x);
        if (xtpe === "object") {
            if (x instanceof BigInt) {
                return x;
            }
            else {
                return new BigInt(1, true);
            }
        }

        if (xtpe === "string") {
            return BigInt.fromString(x);
        }

        if (xtpe === "number") {
            if (-0x7FFFFFFF <= x && x <= 0x7FFFFFFF) {
                return BigInt.fromInt(x);
            }

            let xStr = x + "";
            let eIndex = xStr.indexOf("e", 0);
            if (eIndex === -1) {
                return BigInt.fromString(xStr);
            }

            let x1 = xStr.substr(0, eIndex);
            let x2 = xStr.substr(eIndex + 2, xStr.length - (eIndex + 2));
            let fpt = x1.indexOf(".", 0);
            let x2Int: number;

            if (fpt !== -1) {
                let np = x1.length - (fpt + 1);
                x1 = x1.substr(0, fpt) + x1.substr(fpt + 1, np);
                x2Int = parseInt(x2) - np;
            }
            else {
                x2Int = parseInt(x2);
            }

            while (x2Int-- > 0) {
                x1 += "0";
            }

            return BigInt.fromString(x1);
        }

        return new BigInt(1, true);
    }

    /**相加 */
    public static plus(x: any, y: any): BigInt {
        let bx = BigInt.fromAny(x);
        let by = BigInt.fromAny(y);
        return BigInt.add(bx, by, true);
    }

    /**相减 */
    public static minus(x: any, y: any): BigInt {
        let bx = BigInt.fromAny(x);
        let by = BigInt.fromAny(y);
        return BigInt.add(bx, by, false);
    }

    /**相乘 */
    public static mul(x: any, y: any): BigInt {
        let bx = BigInt.fromAny(x);
        let by = BigInt.fromAny(y);
        let maxLen = bx.len + by.len + 1;
        let result = new BigInt(maxLen, bx.sign == by.sign);
        let xds = bx.digits;
        let yds = by.digits;
        let zds = result.digits;
        let ylen = by.len;

        while (maxLen-- > 0) {
            zds[maxLen] = 0;
        }

        for (let i = 0; i < bx.len; i++) {
            let dd = xds[i];
            if (dd === 0) {
                continue;
            }
            let n = 0;
            let j = 0;
            for (; j < ylen; j++) {
                let ee = n + dd * yds[j];
                n = zds[i + j] + ee;
                if (ee) {
                    zds[i + j] = (n & 0xffff);
                }
                n >>>= 16;
            }
            if (n) {
                zds[i + j] = n;
            }
        }

        return result.norm();
    }

    /**相除 */
    public static div(x: any, y: any): BigInt {
        let bx = BigInt.fromAny(x);
        let by = BigInt.fromAny(y);
        return BigInt.divmod(bx, by, 0);
    }

    /**取模 */
    public static mod(x: any, y: any): BigInt {
        let bx = BigInt.fromAny(x);
        let by = BigInt.fromAny(y);
        return BigInt.divmod(bx, by, 1);
    }

    /**比大小 */
    public static cmp(x: any, y: any): number {
        if (x === y) {
            return 0;	// Same object
        }

        let bx: BigInt = BigInt.fromAny(x);
        let by: BigInt = BigInt.fromAny(y);
        let xlen = bx.len;

        if (bx.sign !== by.sign) {
            return (bx.sign) ? 1 : -1;
        }
        if (xlen < by.len) {
            return (bx.sign) ? -1 : 1;
        }
        if (xlen > by.len) {
            return (bx.sign) ? 1 : -1;
        }

        while (xlen-- && (bx.digits[xlen] === by.digits[xlen]));

        if (-1 === xlen) {
            return 0;
        }
        else {
            return (bx.digits[xlen] > by.digits[xlen]) ? (bx.sign ? 1 : -1) : (bx.sign ? -1 : 1);
        }
    }

    /**加法 */
    private static add(x: BigInt, y: BigInt, sign: boolean): BigInt {
        let num: number;
        let i: number;
        let len: number;
        let result: BigInt;

        sign = (sign === y.sign);
        if (x.sign !== sign) {
            return sign ? BigInt.subInternal(y, x) : BigInt.subInternal(x, y);
        }

        if (x.len > y.len) {
            len = x.len + 1;
            result = x;
            x = y;
            y = result;
        }
        else {
            len = y.len + 1;
        }
        result = new BigInt(len, sign);

        len = x.len;
        for (i = 0, num = 0; i < len; i++) {
            num += x.digits[i] + y.digits[i];
            result.digits[i] = (num & 0xffff);
            num >>>= 16;
        }

        len = y.len;
        while (num && i < len) {
            num += y.digits[i];
            result.digits[i++] = (num & 0xffff);
            num >>>= 16;
        }

        while (i < len) {
            result.digits[i] = y.digits[i];
            i++;
        }
        result.digits[i] = (num & 0xffff);

        return result.norm();
    }

    /**减法 */
    private static subInternal(x: BigInt, y: BigInt): BigInt {
        let swap = false;
        if (x.len < y.len) {
            let z = x;
            x = y;
            y = z;
            swap = true;
        }
        else if (x.len === y.len) {
            let i = x.len;
            while (i > 0) {
                i--;
                if (x.digits[i] > y.digits[i]) {
                    break;
                }
                if (x.digits[i] < y.digits[i]) {
                    let z = x;
                    x = y;
                    y = z;
                    swap = true;
                    break;
                }
            }
        }

        let z = new BigInt(x.len, !swap);
        let zds = z.digits;
        let i = 0;
        let num = 0;

        for (; i < y.len; i++) {
            num += x.digits[i] - y.digits[i];
            zds[i] = (num & 0xffff);
            num >>>= 16;
        }
        while (num && i < x.len) {
            num += x.digits[i];
            zds[i++] = (num & 0xffff);
            num >>>= 16;
        }
        while (i < x.len) {
            zds[i] = x.digits[i];
            i++;
        }

        return z.norm();
    }

    /**除并且取模 */
    private static divmod(x: BigInt, y: BigInt, modulo): BigInt {
        let ny = y.len;
        let yds = y.digits;
        if (ny === 0 && yds[0] === 0) {
            return;	// Division by zero
        }

        let nx = x.len;
        if (nx < ny || nx == ny && x.digits[nx - 1] < y.digits[ny - 1]) {
            return modulo ? x.norm() : new BigInt(1, true);
        }

        let xds = x.digits;

        if (ny === 1) {
            let dd = yds[0];
            let z = x.clone();
            let zds = z.digits;
            let t2 = 0;
            let i = nx;
            while (i--) {
                t2 = t2 * 65536 + zds[i];
                zds[i] = (t2 / dd) & 0xffff;
                t2 %= dd;
            }
            z.sign = (x.sign === y.sign);
            if (modulo) {
                if (!x.sign) {
                    t2 = -t2;
                }
                if (x.sign !== y.sign) {
                    t2 = t2 + yds[0] * (y.sign ? 1 : -1);
                }
                return BigInt.fromInt(t2);
            }
            return z.norm();
        }

        let z = new BigInt(nx === ny ? nx + 2 : nx + 1, x.sign === y.sign);
        let zds = z.digits;

        if (nx === ny) {
            zds[nx + 1] = 0;
        }

        while (!yds[ny - 1]) {
            ny--;
        }

        let dd = (65536 / (yds[ny - 1] + 1)) & 0xffff;
        if (dd !== 1) {
            let yy = y.clone();
            let tds = yy.digits;
            let j = 0;
            let num = 0;
            while (j < ny) {
                num += yds[j] * dd;
                tds[j++] = num & 0xffff;
                num >>= 16;
            }
            yds = tds;
            j = 0;
            num = 0;
            while (j < nx) {
                num += xds[j] * dd;
                zds[j++] = num & 0xffff;
                num >>= 16;
            }
            zds[j] = num & 0xffff;
        }
        else {
            zds[nx] = 0;
            let j = nx;
            while (j--) {
                zds[j] = xds[j];
            }
        }

        let j = nx === ny ? nx + 1 : nx;
        do {
            let q = 0;
            if (zds[j] === yds[ny - 1]) {
                q = 65535;
            }
            else {
                q = ((zds[j] * 65536 + zds[j - 1]) / yds[ny - 1]) & 0xffff;
            }

            if (q) {
                let i = 0;
                let num = 0;
                let t2 = 0;
                do {			// multiply and subtract
                    t2 += yds[i] * q;
                    let ee = num - (t2 & 0xffff);
                    num = zds[j - ny + i] + ee;
                    if (ee) {
                        zds[j - ny + i] = num & 0xffff;
                    }
                    num >>= 16;
                    t2 >>>= 16;
                } while (++i < ny);

                num += zds[j - ny + i] - t2; // borrow from high digit; don't update

                while (num) {		// "add back" required
                    i = 0;
                    num = 0;
                    q--;
                    do {
                        let ee = num + yds[i];
                        num = zds[j - ny + i] + ee;
                        if (ee) {
                            zds[j - ny + i] = num & 0xffff;
                        }
                        num >>= 16;
                    } while (++i < ny);
                    num--;
                }
            }
            zds[j] = q;
        } while (--j >= ny);

        if (modulo) {			// just normalize remainder
            let mod = z.clone();
            if (dd) {
                zds = mod.digits;
                let t2 = 0;
                let i = ny;
                while (i--) {
                    t2 = (t2 * 65536) + zds[i];
                    zds[i] = (t2 / dd) & 0xffff;
                    t2 %= dd;
                }
            }
            mod.len = ny;
            mod.sign = x.sign;
            if (x.sign !== y.sign) {
                return BigInt.add(mod, y, true);
            }
            return mod.norm();
        }
        else {
            let div = z.clone();
            zds = div.digits;
            j = (nx === ny ? nx + 2 : nx + 1) - ny;
            for (let i = 0; i < j; i++) {
                zds[i] = zds[i + ny];
            }
            div.len = j;
            return div.norm();
        }
    }
}