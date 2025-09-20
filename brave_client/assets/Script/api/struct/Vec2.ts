import { AutoRecover } from "../utils/AutoRecover";
import { Pool } from "../utils/Pool";

/**
 * 2D向量和坐标
 */
export class Vec2 extends cc.Vec2 {

    /**已释放 */
    protected _destroyed = false;
    /**自动释放 */
    protected _autoRecover = false;

    private constructor() {
        super();
    }

    /**释放 */
    public destroy(): boolean {
        if (this._destroyed) {
            return false;
        }
        this._destroyed = true;
        if (this._autoRecover) {
            AutoRecover.remove(this);
            this._autoRecover = false;
        }
        return true;
    }


    /**重置 */
    protected reset(): this {
        this._destroyed = false;
        return this;
    }

    /**
     * 自动释放
     * @param delay > 0-自动 <= 0取消，默认为1
     */
    public autoRecover(delay = 1): this {
        if (delay > 0) {
            this._autoRecover = true;
            AutoRecover.add(this, delay);
        }
        else {
            AutoRecover.remove(this);
            this._autoRecover = false;
        }
        return this;
    }

    /**
     * 设置坐标
     * @param x 
     * @param y 
     */
    public setTo(x: number | Vec2 | cc.Vec2, y?: number): this {
        if (typeof (x) === 'number') {
            this.x = x;
            this.y = y || 0;
        }
        else {
            this.x = x.x;
            this.y = x.y;
        }
        return this;
    }

    /**
     * 相等
     * @param v 
     * @param tolerance 
     */
    public equals(v: Vec2 | cc.Vec2, tolerance = 0): boolean {
        if (!v) {
            return false;
        }
        if (v === this) {
            return true;
        }
        if (tolerance > 0) {
            return Math.abs(this.x - v.x) < tolerance && Math.abs(this.y - v.y) < tolerance;
        }
        else {
            return this.x === v.x && this.y === v.y;
        }
    }


    /**
     * 距离
     * @param dst 
     */
    public distance(dst: Vec2 | cc.Vec2): number {
        const dx = dst.x - this.x;
        const dy = dst.y - this.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        return d;
    }


    /**
     * 获取法向量
     * @param out 
     * @param positive true -> dx > 0 || (dx === 0 && dy > 0)
     * @param autoRecover 
     */
    public getNormalVector(out?: Vec2, positive = true, autoRecover = true): Vec2 {
        out = out || Vec2.create(autoRecover);

        let dx = -this.y;
        let dy = this.x;

        if (dx === 0) {
            dy = positive ? Math.abs(dy) : -Math.abs(dy);
        }
        else {
            if ((dx < 0 && positive)
                || (dx > 0 && !positive)) {
                dx = -dx;
                dy = -dy;
            }
        }

        out.x = dx;
        out.y = dy;
        out.normalizeSelf();

        return out;
    }


    /**
    * 创建
    * @param autoRecover 自动释放 (默认true)
    */
    public static create(autoRecover = true): Vec2 {
        const v = (Pool.createByClass(Vec2) as Vec2).reset();
        if (autoRecover) {
            v.autoRecover();
        }
        return v;
    }
}