import { Vec2 } from "../struct/Vec2";
import { AutoRecoverObject } from "../utils/AutoRecover";
import { Pool } from "../utils/Pool";


/**矩阵 */
export class Matrix extends AutoRecoverObject {
    public a: number;
    public b: number;
    public c: number;
    public d: number;
    public tx: number;
    public ty: number;

    private constructor() {
        super();
    }

    /**释放 */
    public destroy(): boolean {
        if (!super.destroy()) {
            return false;
        }
        Pool.recoverByClass(this);
        return true;
    }

    /**克隆 */
    public clone(out?: Matrix): Matrix {
        const matrix = out || Matrix.create();

        matrix.a = this.a;
        matrix.b = this.b;
        matrix.c = this.c;
        matrix.d = this.d;
        matrix.tx = this.tx;
        matrix.ty = this.ty;

        return matrix;
    }

    /**逆矩阵 */
    public invert(): this {
        const a1 = this.a;
        const b1 = this.b;
        const c1 = this.c;
        const d1 = this.d;
        const tx1 = this.tx;
        const n = (a1 * d1) - (b1 * c1);

        this.a = d1 / n;
        this.b = -b1 / n;
        this.c = -c1 / n;
        this.d = a1 / n;
        this.tx = ((c1 * this.ty) - (d1 * tx1)) / n;
        this.ty = -((a1 * this.ty) - (b1 * tx1)) / n;

        return this;
    }

    /**
     * 坐标转换
     * @param p 
     * @param autoRecover 自动释放
     */
    public transformPoint(p: Vec2, autoRecover = true): Vec2 {
        const v = Vec2.create(autoRecover);
        v.x = this.a * p.x + this.c * p.y + this.tx;
        v.y = this.b * p.x + this.d * p.y + this.ty;
        return v;
    }

    /**
     * 创建
     * @param autoRecover 自动释放
     */
    public static create(autoRecover = true): Matrix {
        const m = (Pool.createByClass(Matrix) as Matrix).reset();
        if (autoRecover) {
            m.autoRecover();
        }
        return m;
    }
}