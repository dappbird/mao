import { ComplexNum } from "./ComplexNum";

//3开根号
const SQURT_3 = Math.sqrt(3);

/**方程式工具 */
export abstract class Formula {

    /**
     * 趋近0
     * @param num 
     * @param tolerance 
     */
    public static near0(num: number, tolerance = 0.0000001) {
        return Math.abs(num) <= tolerance;
    }

    /**
     * 计算方程ax+b=0的解
     * @param a 
     * @param b 
     * @param results 长度会被重置
     */
    public static calcLineFormulaZero(a: number, b: number, results?: ComplexNum[]): ComplexNum[] {
        results ? results.length = 0 : (results = []);
        if (a !== 0) {
            results.push(ComplexNum.create(-b / a));
        }
        return results;
    }

    /**
     * 计算方程ax^2+bx+c=0的两个解
     * @param a 
     * @param b 
     * @param c 
     * @param results 长度会被重置
     */
    public static calcSquareFormulaZero(a: number, b: number, c: number, results?: ComplexNum[]): ComplexNum[] {
        if (this.near0(a)) {
            return this.calcLineFormulaZero(b, c, results);
        }

        results = ComplexNum.create(b * b - 4 * a * c).squareRoot(results);

        for (let i = 0; i < 2; i++) {
            results[i].add(-b, true).div(2 * a, true);
        }

        return results;
    }

    /**缓存池 */
    private static CUBIC_COMPLEX_POOL: ComplexNum[] = [];

    /**
     * 计算方程ax^3+bx^2+cx+d=0的3个解 (盛金公式法)
     * @param a 
     * @param b 
     * @param c 
     * @param d 
     * @param results 长度会被重置
     */
    public static calcCubicFormulaZero(a: number, b: number, c: number, d: number, results?: ComplexNum[]): ComplexNum[] {

        results = results || [];

        //最高次项系数为0，用低一次的方程求解
        if (this.near0(a)) {
            return this.calcSquareFormulaZero(b, c, d, results);
        }

        //形如ax^3+d=0的情况，直接开方即可
        if (this.near0(b) && this.near0(c)) {
            return ComplexNum.create(-d / a).cubicRoot(results);
        }

        //ax^3+bx^2+cx=0，常数项为0
        if (this.near0(d)) {
            if (this.near0(c)) {
                //一次项为0，两个根为0，然后降为一次即可
                this.calcLineFormulaZero(a, b, results);
                results.push(ComplexNum.create(), ComplexNum.create());
                return results;
            }
            else {
                //一个根为0，然后降为两次即可
                this.calcSquareFormulaZero(a, b, c, results);
                results.push(ComplexNum.create());
                return results;
            }
        }

        const A = b * b - 3 * a * c;
        const B = b * c - 9 * a * d;

        if (A == 0 && B == 0) {
            const v = ComplexNum.create(-b / (3 * a));
            results.push(v, v.clone(), v.clone());
        }
        else {
            const C = c * c - 3 * b * d;
            const DELTA = B * B - 4 * A * C;

            if (DELTA === 0) {
                const K = B / A;
                const v = ComplexNum.create(-K / 2);
                results.push(ComplexNum.create(-b / a + K), v, v.clone());
            }
            else if (DELTA > 0) {
                //y的立方根
                const ys = ComplexNum.create(DELTA).squareRoot(this.CUBIC_COMPLEX_POOL);
                for (let i = 0; i < 2; i++) {
                    const y = ys[i].add(-B, true).div(2, true).mul(a * 3, true).add(A * b, true);
                    const pow3 = Math.pow(Math.abs(y.real), 1 / 3);
                    y.setTo((y.real > 0 ? 1 : -1) * pow3);
                }

                //x1
                results.push(ComplexNum.create(-b).sub(ys[0], true).sub(ys[1], true).div(3 * a, true));

                //x2 x3
                const s3 = SQURT_3;
                for (let i = 0; i < 2; i++) {
                    let x = ys[0].clone().sub(ys[1], true).mul(ComplexNum.I, true).mul(i == 0 ? s3 : -s3, true);
                    x.add(-2 * b, true).add(ys[0], true).add(ys[1], true);
                    x.div(6 * a, true);
                    results.push(x);
                }
            }
            else {
                const a3 = 3 * a;
                const sA = Math.sqrt(A);
                const s3 = SQURT_3;

                //盛金公式上说这种情况下A必大于0，所以就没用复数来搞了
                const T = (2 * A * b - a3 * B) / (2 * Math.sqrt(A * A * A));
                const theta = Math.acos(T) / 3;
                const cost = Math.cos(theta);
                const sint = Math.sin(theta);

                results.push(ComplexNum.create((-b - 2 * sA * cost) / a3));
                results.push(ComplexNum.create((-b + sA * (cost + s3 * sint)) / a3));
                results.push(ComplexNum.create((-b + sA * (cost - s3 * sint)) / a3));
            }
        }

        return results;
    }


    /**缓存池 */
    private static FOUR_COMPLEX_POOL: ComplexNum[] = [];

    /**
     * 计算方程ax^4+bx^3+cx^2+dx+e=0的4个解 (费拉里(Ferrari)公式)
     * @param a 
     * @param b 
     * @param c 
     * @param d 
     * @param e 
     * @param results 长度会被重置
     */
    public static calcFourFormulaZero(a: number, b: number, c: number, d: number, e: number, results?: ComplexNum[]): ComplexNum[] {

        results = results || [];

        //低一次的方程求解
        if (this.near0(a)) {
            return this.calcCubicFormulaZero(b, c, d, e, results);
        }

        //ax^4+e=0 直接开方
        if (this.near0(b)
            && this.near0(c)
            && this.near0(d)) {
            return ComplexNum.create(-e / a).getRoot(4, results);
        }

        //ax^4+bx^3=0，常数项，一次项，二次项均为0，则有三个根为0，降到1次
        if (this.near0(c)
            && this.near0(d)
            && this.near0(e)) {
            this.calcLineFormulaZero(a, b, results);
            results.push(ComplexNum.create(), ComplexNum.create(), ComplexNum.create());
            return results;
        }

        //ax^4+bx^3+cx^2=0，常数项和一次项为0，则有两个根为0，降到2次
        if (this.near0(d)
            && this.near0(e)) {
            this.calcSquareFormulaZero(a, b, c, results);
            results.push(ComplexNum.create(), ComplexNum.create());
            return results;
        }

        //ax^4+bx^3+cx^2+dx=0，常数项为0，有一个根为0，降到3次
        if (this.near0(e)) {
            this.calcCubicFormulaZero(a, b, c, d, results);
            results.push(ComplexNum.create());
            return results;
        }

        //ax^4+cx^2+e=0，一次项和三次项为0，为双二次方程，用换元法让y=x^2 降为两次
        if (this.near0(b)
            && this.near0(d)) {
            const vs = this.calcSquareFormulaZero(a, c, e, this.FOUR_COMPLEX_POOL);
            vs[1].squareRoot(results);
            const v1 = results[0];
            const v2 = results[1];
            vs[0].squareRoot(results);
            results.push(v1, v2);
            return results;
        }

        const t1 = ComplexNum.create();
        const t2 = ComplexNum.create();
        const t3 = ComplexNum.create();

        const md = b * b - 8 / 3 * a * c;
        const a4 = 4 * a;

        //开始公式求解
        const P = (c * c + 12 * a * e - 3 * b * d) / 9;
        const Q = (27 * a * d * d + 2 * c * c * c + 27 * b * b * e - 72 * a * c * e - 9 * b * c * d) / 54;
        const D = t1.setTo(Q * Q - P * P * P).squareRoot(this.FOUR_COMPLEX_POOL, 1)[0];
        const u1 = t1.setTo(Q).add(D, true).cubicRoot(this.FOUR_COMPLEX_POOL, 1)[0];
        const u2 = t1.setTo(Q).sub(D, true).cubicRoot(this.FOUR_COMPLEX_POOL, 1)[0];
        const u = u1.length > u2.length ? u1 : u2;
        const leftu = u1.length > u2.length ? u2 : u1;
        const v = (u.real === 0 && u.imaginary === 0) ? leftu.setTo() : (leftu.setTo(P).div(u, true));
        const w = ComplexNum.create(-1 / 2, SQURT_3 / 2);

        //算出所有的m来，并取出最大值
        {
            let maxLen = 0;
            for (let k = 1; k <= 3; k++) {
                //w^[k-1]*u as p0
                u.clone(t1);
                for (let i = 0; i < k - 1; i++) {
                    t1.mul(w, true);
                }

                //w^[4-k]*v as p1
                v.clone(t2);
                for (let i = 0; i < 4 - k; i++) {
                    t2.mul(w, true);
                }

                //4a(p0 + p1)
                t1.add(t2, true).mul(a4, true);

                const len = t2.setTo(md).add(t1, true).squareRoot(this.FOUR_COMPLEX_POOL, 1)[0].length;
                if (k === 1 || len > maxLen) {
                    maxLen = len;
                    t1.clone(t3);
                }
            }
        }

        //(M,S,T）的取值最好选择 最大的一组，这样计算 T 时数值最稳定
        let M = t1.setTo(md).add(t3, true).squareRoot(this.FOUR_COMPLEX_POOL, 1)[0];  //借用t1，算完就解引用
        let S: ComplexNum; //t2
        let T: ComplexNum; //omega

        if (this.near0(M.real) && this.near0(M.imaginary)) {
            M.setTo();
            S = t2.setTo(md);
            T = t3.setTo();
        }
        else {
            M = t1.setTo(md).add(t3, true).squareRoot(this.FOUR_COMPLEX_POOL, 1)[0];
            S = t2.setTo(2 * md).sub(t3, true);
            T = t3.setTo(8 * a * b * c).sub(16 * a * a * d, true).sub(2 * b * b * b, true).div(M, true);
        }

        //4个解，深度借用t1
        for (let n = 1; n <= 4; n++) {
            T.clone(t1);
            if (n > 2) {
                t1.mul(-1, true);     //-1的[n/2]次方，[n/2]表示小于n/2的最大整数
            }

            const v = t1.add(S, true).squareRoot(this.FOUR_COMPLEX_POOL, 1)[0];
            if (n % 2 === 0) {
                v.mul(-1, true);      //-1的[n+1]次方
            }

            M.clone(t1);
            if (n > 2) {
                t1.mul(-1, true);
            }
            v.sub(b, true).add(t1, true).div(a4, true);

            results.push(v);
        }

        return results;
    }

    /**
     * 通过复数解得到实数解的方法，可能有相等的实根 
     * @param complexNums 
     * @param out 输出，不会重置length = 0
     * @param tolerance 
     */
    public static getRealSolutions(complexNums: ComplexNum[], out?: number[], tolerance = 0.0000001): number[] {
        out = out || [];
        for (let i = 0, len = complexNums.length; i < len; i++) {
            const item = complexNums[i];
            if (this.near0(item.imaginary, tolerance)) {
                out.push(item.real);
            }
        }
        return out;
    }
}