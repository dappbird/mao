import { AutoRecover } from "../utils/AutoRecover";
import { Pool } from "../utils/Pool";

/**
 * 4维向量和坐标
 */
export class Vec4 extends cc.Vec4 {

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
     * @param z 
     * @param w 
     */
    public setTo(x: number | Vec4 | cc.Vec4, y?: number, z?: number, w?: number): this {
        if (typeof (x) === 'number') {
            this.x = x;
            this.y = y || 0;
            this.z = z || 0;
            this.w = w || 0;
        }
        else {
            this.x = x.x;
            this.y = x.y;
            this.z = x.z;
            this.w = x.w;
        }
        return this;
    }

    public get minX() {
        return this.x;
    }

    public set minX(v: number) {
        this.x = v;
    }

    public get maxX() {
        return this.z;
    }

    public set maxX(v: number) {
        this.z = v;
    }

    public get minY() {
        return this.y;
    }

    public set minY(v: number) {
        this.y = v;
    }

    public get maxY() {
        return this.w;
    }

    public set maxY(v: number) {
        this.w = v;
    }

    /**
     * 更新范围
     * @param zones 
     */
    public updateZone(zones: Vec4[] | cc.Vec4[] | any[], cb?: (n: any) => Vec4): this {
        if (zones && zones.length > 0) {
            const isVec4 = (zones[0] instanceof cc.Vec4) || !cb;
            let minx: number;
            let maxx: number;
            let miny: number;
            let maxy: number;

            for (let i = 0, len = zones.length; i < len; i++) {
                const z: Vec4 = isVec4 ? zones[i] : cb(zones[i]);
                if (i === 0) {
                    minx = z.x;
                    maxx = z.z;
                    miny = z.y;
                    maxy = z.w;
                }
                else {
                    if (minx > z.x) {
                        minx = z.x;
                    }
                    if (maxx < z.z) {
                        maxx = z.z;
                    }
                    if (miny > z.y) {
                        miny = z.y;
                    }
                    if (maxy < z.w) {
                        maxy = z.w;
                    }
                }
            }

            this.x = minx;
            this.y = miny;
            this.z = maxx;
            this.w = maxy;
        }

        return this;
    }

    /**
     * 相交
     * @param v 
     */
    public isIntersect(dst: Vec4 | cc.Vec4): boolean {
        if (!dst
            || this.x > dst.z
            || this.z < dst.x
            || this.y > dst.w
            || this.w < dst.y) {
            return false;
        }
        return true;
    }

    /**
    * 创建
    * @param autoRecover 自动释放 (默认true)
    */
    public static create(autoRecover = true): Vec4 {
        const v = (Pool.createByClass(Vec4) as Vec4).reset();
        if (autoRecover) {
            v.autoRecover();
        }
        return v;
    }
}