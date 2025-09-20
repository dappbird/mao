import { AutoRecover } from "../utils/AutoRecover";
import { Pool } from "../utils/Pool";

/**
 * 3D向量和坐标
 */
export class Vec3 extends cc.Vec3 {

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
        this.x = 0;
        this.y = 0;
        this.z = 0;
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
     * @param z 
     */
    public setTo(x: number | Vec3 | cc.Vec3, y?: number, z?: number): this {
        if (typeof (x) === 'number') {
            this.x = x;
            this.y = y || 0;
            this.z = z || 0;
        }
        else {
            this.x = x.x;
            this.y = x.y;
            this.z = x.z;
        }
        return this;
    }

    /**
    * 创建
    * @param autoRecover 自动释放 (默认true)
    */
    public static create(autoRecover = true): Vec3 {
        const v = (Pool.createByClass(Vec3) as Vec3).reset();
        if (autoRecover) {
            v.autoRecover();
        }
        return v;
    }
}