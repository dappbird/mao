import { AutoRecoverObject } from "../utils/AutoRecover";
import { Pool } from "../utils/Pool";

/**
 * 复数
 */
export class ComplexNum extends AutoRecoverObject {

    //常用预生成
    public static readonly I = ComplexNum.create(0, 1, false);
    public static readonly OMEGA = ComplexNum.create(1 / 2, Math.sqrt(3) / 2, false);
    public static readonly OMEGA_SQUARE = ComplexNum.create(1 / 2, Math.sqrt(3) / 2, false);
    public static readonly OMEGA_CUBIC = ComplexNum.create(1, 0, false);
    public static readonly OMEGA_ZERO = ComplexNum.create(1, 0, false);


    /**
     * 创建
     * @param real 
     * @param imaginary 
     */
    public static create(real = 0, imaginary = 0, autoRecover = true): ComplexNum {
        const v: ComplexNum = Pool.createByClass(ComplexNum);
        v.setTo(real, imaginary);
        v.autoRecover(autoRecover ? 1 : 0);
        return v;
    }



    //////////////////////////////////////


    /**实数 */
    protected _real = 0;
    /**虚数 */
    protected _imaginary = 0;

    /**释放 */
    public destroy(): boolean {
        if (!super.destroy()) {
            return false;
        }
        Pool.recoverByClass(this);
        return true;
    }

    /**实数 */
    public get real(): number {
        return this._real;
    }

    /**实数 */
    public set real(v: number) {
        this._real = v;
    }

    /**虚数 */
    public get imaginary(): number {
        return this._imaginary;
    }

    /**虚数 */
    public set imaginary(v: number) {
        this._imaginary = v;
    }

    /**设置 */
    public setTo(real = 0, imaginary = 0): this {
        this._real = real;
        this._imaginary = imaginary;
        return this;
    }

    /**
     * 克隆
     * @param results 
     */
    public clone(results?: ComplexNum): ComplexNum {
        results = results || ComplexNum.create();
        results.setTo(this._real, this._imaginary);
        return results;
    }

    /**相等 */
    public equals(v: ComplexNum, tolerance = 0.0000001): boolean {
        return v && (v === this || (Math.abs(v._real - this._real) < tolerance && Math.abs(v._imaginary - this._imaginary) < tolerance));
    }

    /**
     * 加
     * @param v 
     * @param useThis 
     */
    public add(v: number | ComplexNum, useThis = false): ComplexNum {
        const results = useThis ? this : ComplexNum.create();
        if (v instanceof ComplexNum) {
            results.setTo(this._real + v._real, this._imaginary + v._imaginary);
        }
        else {
            results.setTo(this._real + v, this._imaginary);
        }
        return results;
    }

    /**
     * 减
     * @param v 
     * @param useThis 
     */
    public sub(v: number | ComplexNum, useThis = false): ComplexNum {
        const results = useThis ? this : ComplexNum.create();
        if (v instanceof ComplexNum) {
            results.setTo(this._real - v._real, this._imaginary - v._imaginary);
        }
        else {
            results.setTo(this._real - v, this._imaginary);
        }
        return results;
    }


    /**
     * 乘（复数乘法 （运算法则是利用多项式乘法展开）
     * @param v 
     * @param useThis 
     */
    public mul(v: number | ComplexNum, useThis = false): ComplexNum {
        const results = useThis ? this : ComplexNum.create();
        if (v instanceof ComplexNum) {
            const r = this._real * v._real - this._imaginary * v._imaginary;
            const i = this._imaginary * v._real + this._real * v._imaginary;
            results.setTo(r, i);
        }
        else {
            results.setTo(this._real * v, this._imaginary * v);
        }
        return results;
    }


    /**
    * 除(通过平方差公式，分子分母同时乘以分母的共轭复数以去除分母中的虚部，然后就利用乘法法则进行计算)
    * @param v 
    * @param useThis 
    */
    public div(v: number | ComplexNum, useThis = false): ComplexNum {
        const results = useThis ? this : ComplexNum.create();
        if (v instanceof ComplexNum) {
            const denominator = v._real * v._real + v._imaginary * v._imaginary;
            const r = (this._real * v._real + this._imaginary * v._imaginary) / denominator;
            const i = (this._imaginary * v._real - this._real * v._imaginary) / denominator;
            results.setTo(r, i);
        }
        else {
            results.setTo(this._real / v, this._imaginary / v);
        }
        return results;
    }

    /**模 */
    public get length() {
        return Math.sqrt(this._real * this._real + this._imaginary * this._imaginary);
    }

    /**
     * 开平方
     * @param results 长度会被重置
     * @param need
     */
    public squareRoot(results?: ComplexNum[], need = 2): ComplexNum[] {
        return this.getRoot(2, results, need);
    }

    /**
     * 开立方
     * @param results 长度会被重置
     * @param need 
     */
    public cubicRoot(results?: ComplexNum[], need = 3): ComplexNum[] {
        return this.getRoot(3, results, need);
    }

    /**
     * 开任意整数次方的运算 
     * @param times 
     * @param results 长度会被重置
     * @param need 
     */
    public getRoot(times: number, results?: ComplexNum[], need = times): ComplexNum[] {
        const angle = this.angle / times;
        const angleUnit = 2 * Math.PI / times;
        const lengthRoot = Math.pow(this.length, 1 / times);

        results ? results.length = 0 : (results = []);

        for (let i = 0; i < times; i++) {
            if (i >= need) {
                break;
            }
            const ca = (angle + i * angleUnit);
            results.push(ComplexNum.create(lengthRoot * Math.cos(ca), lengthRoot * Math.sin(ca)));
        }

        return results;
    }

    /**复数的辐角主值 (弧度)*/
    public get angle() {
        if (Math.abs(this._imaginary) < 0.0000001) {
            return this._real > 0 ? 0 : Math.PI;
        }
        else if (Math.abs(this._real) < 0.0000001) {
            return this._imaginary > 0 ? (Math.PI * 0.5) : (this._imaginary === 0 ? 0 : - Math.PI * 0.5);
        }
        else {
            return Math.atan2(this._imaginary, this._real);
        }
    }

    /**
     * 复数的辐角主值(角度)
     */
    public get degree() {
        if (Math.abs(this._imaginary) < 0.0000001) {
            return this._real > 0 ? 0 : 180;
        }
        else if (Math.abs(this._real) < 0.0000001) {
            return this._imaginary > 0 ? 90 : (this._imaginary === 0 ? 0 : 270);
        }
        else {
            return Math.atan2(this._imaginary, this._real) / Math.PI * 180;
        }
    }

    /**
     * 字符串
     */
    public toString(): string {
        const realStr = (this._real != 0 || this._imaginary === 0) ? (this._real + '') : '';
        const imageStr = (this._imaginary === 0) ? '' : ((this._imaginary < 0 ? ('-' + (-this._imaginary)) : ((realStr == '' ? '' : '+') + this._imaginary)) + 'i');
        return realStr + imageStr;
    }
}
