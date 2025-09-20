import { Vec2 } from "../struct/Vec2";
import { Vec3 } from "../struct/Vec3";
import { Vec4 } from "../struct/Vec4";

/**
 * 直线 
 */
export class Line {

    //计算与贝塞尔曲线碰撞时的参数
    public A = 0;
    public B = 0;
    public C = 0;


    /**点 */
    protected points: Vec2[] = null;
    /**直线 ax + by + c = 0形式的参数 */
    protected lineABC: Vec3 = null;
    /**范围 */
    protected zone: Vec4 = null;
    /**线段长度 */
    protected segmentLength = 0;
    /**重新计算ABC */
    protected _needRecalculation = true;


    /**
     * 构造
     */
    public constructor() {
        this.lineABC = Vec3.create(false);
        this.zone = Vec4.create(false);
        this.points = [];
        for (let i = 0; i < 2; i++) {
            this.points[i] = Vec2.create(false);
        }
    }


    /**释放 */
    public destroy(): void {
        if (this.points) {
            for (let i = 0; i < this.points.length; i++) {
                this.points[i].destroy();
            }
            this.points = null;
        }
        if (this.zone) {
            this.zone.destroy();
            this.zone = null;
        }
        if (this.lineABC) {
            this.lineABC.destroy();
            this.lineABC = null;
        }
    }


    /**
     * 设置数据脏标记
     */
    public setDirty(): this {
        this._needRecalculation = true;
        return this;
    }


    /**
     * 获取长度
     */
    public getLength(): number {
        this._needRecalculation && this.reCalculation();
        return this.segmentLength;
    }


    /**
     * 获取顶点列表(获取后通过 X Y 直接修改不会更新相关计算， 除非 setDirty)
     */
    public getPointList(): Vec2[] {
        return this.points;
    }


    /**
    * 获取顶点(直接获取后通过 X Y 直接修改不会更新相关计算， 除非 setDirty)
    * @param type 
    */
    public getPoint(type: number, copy = true): Vec2 {
        return copy ? Vec2.create().setTo(this.points[type]) : this.points[type];
    }


    /**
    * 一次性设置所有点
    * @param pints 
    */
    public setPointList(points: Vec2[] | cc.Vec2[]): this {
        if (!points || points.length < 2) {
            console.error('points length must be 2.');
            return this;
        }
        const ps = this.points;
        for (let i = ps.length - 1; i >= 0; i--) {
            ps[i].x = points[i].x;
            ps[i].y = points[i].y;
        }
        this._needRecalculation = true;
        return this;
    }


    /**设置点 */
    public setPoint(type: number, x: number | Vec2 | cc.Vec2, y?: number): this {
        const p = this.points[type];
        if (typeof (x) === 'number') {
            p.x = x;
            p.y = y || 0;
        }
        else {
            p.x = x.x;
            p.y = x.y;
        }
        this._needRecalculation = true;
        return this;
    }


    /**重新计算 */
    public reCalculation(): this {
        if (!this._needRecalculation) {
            return this;
        }

        this._needRecalculation = false;

        const l0 = this.points[0];
        const l1 = this.points[1];
        this.A = l1.y - l0.y;
        this.B = l0.x - l1.x;
        this.C = l1.x * l0.y - l1.y * l0.x;

        this.segmentLength = l0.distance(l1);

        //计算算式
        const v3 = Line.getLineABC(l0, l1);
        this.lineABC.setTo(v3);
        v3.destroy();

        //计算范围
        const v4 = this.zone;
        v4.x = l0.x < l1.x ? l0.x : l1.x;
        v4.z = l0.x > l1.x ? l0.x : l1.x;
        v4.y = l0.y < l1.y ? l0.y : l1.y;
        v4.w = l0.y > l1.y ? l0.y : l1.y;

        return this;
    }


    /**
    * 在线段范围内
    * @param x 
    */
    public isInSegment(x: number, y: number): boolean {
        this._needRecalculation && this.reCalculation();
        const z = this.zone;
        return x >= z.x && x <= z.z && y >= z.y && y <= z.w;
    }


    /**
     * X在线段范围内
     * @param x 
     */
    public isXInSegment(x: number): boolean {
        this._needRecalculation && this.reCalculation();
        const z = this.zone;
        return x >= z.x && x <= z.z;
    }


    /**
    * Y在线段范围内
    * @param y 
    */
    public isYInSegment(y: number): boolean {
        this._needRecalculation && this.reCalculation();
        const z = this.zone;
        return y >= z.y && y <= z.w;
    }


    /**
     * 获取距离直线上指定点固定长度的坐标
     * @param length 
     * @param point 
     */
    public getLengthPoints(length: number, point: Vec2): Vec2[] {
        this._needRecalculation && this.reCalculation();
        return Line.getLineLengthPoint(length, point, this.lineABC) as Vec2[];
    }


    /**
     * 获取函数参数
     * @param copy 
     */
    public getABC(copy = false): Vec3 {
        this._needRecalculation && this.reCalculation();
        return copy ? Vec3.create().setTo(this.lineABC) : this.lineABC;
    }


    /**
     * 获取范围参数
     * @param copy 
     */
    public getZone(copy = false): Vec4 {
        this._needRecalculation && this.reCalculation();
        return copy ? Vec4.create().setTo(this.zone) : this.zone;
    }


    /**
     * 交点
     * @param l 
     */
    public intersection(l: Line): Vec2 | null {
        if (!l) {
            return null;
        }

        this._needRecalculation && this.reCalculation();
        l._needRecalculation && l.reCalculation();

        //矩形范围判定
        const z0 = this.zone;
        const z1 = l.zone;
        if (z0.x > z1.z
            || z0.y > z1.w
            || z1.x > z0.z
            || z1.y > z0.w) {
            return null;
        }

        const p = Vec2.create(false);
        Line.getLineABCIntersection(this.lineABC, l.lineABC, p);
        if (this.isInSegment(p.x, p.y) && l.isInSegment(p.x, p.y)) {
            p.autoRecover();
            return p;
        }
        else {
            p.destroy();
            return null;
        }
    }


    /**
    * 克隆
    * @param out 
    */
    public clone(out?: Line): Line {
        out = out || new Line();
        out.setPointList(this.points);
        return out;
    }


    /**
     * 相等
     * @param l 
     */
    public equals(l: Line, tolerance = 0): boolean {
        if (!l) {
            return false;
        }

        const src = this.points;
        const dst = l.points;
        for (let i = 0, len = src.length; i < len; i++) {
            if (!src[i].equals(dst[i], tolerance)) {
                return false;
            }
        }

        return true;
    }


    /**
     * 绘制
     * @param g 
     */
    public draw(g: cc.Graphics): void {
        const l0 = this.points[0];
        const l1 = this.points[1];
        g.moveTo(l0.x, l0.y);
        g.lineTo(l1.x, l1.y);
    }


    //////////////////////////////////////////////////

    /**获取线段范围 */
    public static getLineZone(line: Line): Vec4 {
        return line.getZone();
    }


    /**
     * 直线参数（ax + by + c = 0）
     * @param p0 
     * @param p1 
     */
    public static getLineABC(p0: Vec2, p1: Vec2): Vec3 {
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const n = Vec2.create().setTo(dx, dy).normalizeSelf() as Vec2;
        const v3 = Vec3.create();
        v3.x = n.y;
        v3.y = -n.x;
        v3.z = -(v3.x * p0.x + v3.y * p0.y);
        n.destroy();
        return v3;
    }


    /**
    * 直线参数（ax + by + c = 0）
    * @param point 经过的点
    * @param vec 直线向量 
    */
    public static getLineABCByVector(point: Vec2, vec: Vec2): Vec3 {
        const v2 = Vec2.create().setTo(point.x + vec.x, point.y + vec.y);
        const v3 = this.getLineABC(point, v2);
        v2.destroy();
        return v3;
    }


    /**
     * 法线参数（ax + by + c = 0）
     * @param v 参数（ax + by + c = 0）
     * @param point 直线上的点
     */
    public static getLineNormal(v: Vec3, point: Vec2): Vec3 {
        const n = Vec2.create().setTo(v.x, v.y).normalizeSelf() as Vec2;  //A B 法向量为 B, -A
        const v3 = Vec3.create();
        v3.x = n.y;
        v3.y = -n.x;
        v3.z = -(v3.x * point.x + v3.y * point.y);
        n.destroy();
        return v3;
    }


    /**
     * 获取距离点固定长度的点坐标 (左->右，上->下)
     * @param length 长度
     * @param point 基准点
     * @param v 直线方程
     * @param direction <0-逆向，0-顺逆都要，>0-顺向 （X递增，如果X为固定值，则Y递增方向为正方向）
     */
    public static getLineLengthPoint(length: number, point: Vec2, v: Vec3, direction = 0): Vec2[] | Vec2 {
        const n = Vec2.create().setTo(v.x, v.y).normalizeSelf() as Vec2;
        let dx = n.y * length;
        let dy = -n.x * length;
        n.destroy();
        if (dx < 0) {
            dx = -dx;
            dy = -dy;
        }
        else if (dx === 0 && dy < 0) {
            dy = -dy;
        }

        if (0 > direction) {
            return Vec2.create().setTo(point.x - dx, point.y - dy);
        }
        else if (0 < direction) {
            return Vec2.create().setTo(point.x + dx, point.y + dy);
        }
        else {
            return [
                Vec2.create().setTo(point.x - dx, point.y - dy),
                Vec2.create().setTo(point.x + dx, point.y + dy)
            ];
        }
    }


    /**
     * 求两直线的交点(平行返回Nan)
     * @param v1 直线1的ABC方程式
     * @param v2 直线2的ABC方程式
     * @param result 结果存放
     */
    public static getLineABCIntersection(v1: Vec3, v2: Vec3, result?: Vec2): Vec2 {
        const a1 = v1.x;
        const b1 = v1.y;
        const c1 = v1.z;

        const a2 = v2.x;
        const b2 = v2.y;
        const c2 = v2.z;

        let x = 0;
        let y = 0;

        if (b1 === 0) {
            if (b2 === 0) {
                x = NaN;
                y = NaN;
            }
            else {
                x = -c1 / a1;
                y = -(a2 * x + c2) / b2;
            }
        }
        else if (b2 === 0) {
            x = -c2 / a2;
            y = -(a1 * x + c1) / b1;
        }
        else if (a1 === 0) {
            if (a2 === 0) {
                x = NaN;
                y = NaN;
            }
            else {
                y = -c1 / b1;
                x = -(b2 * y + c2) / a2;
            }
        }
        else if (a2 === 0) {
            y = -c2 / b2;
            x = -(b1 * y + c1) / a1;
        }
        else {
            y = (c1 * a2 - a1 * c2) / (a1 * b2 - b1 * a2);
            x = -(b1 * y + c1) / a1;
        }

        if (result) {
            return result.setTo(x, y);
        }
        else {
            return Vec2.create().setTo(x, y);
        }
    }


    /**
     * 线段的交点
     * @param v1 
     * @param v2 
     */
    public static getSegmentPointIntersection(p00: Vec2, p01: Vec2, p10: Vec2, p11: Vec2, tolerance = 0.0000001): Vec2 | null {
        const xmin0 = Math.min(p00.x, p01.x);
        const xmax1 = Math.max(p10.x, p11.x);
        if (xmin0 > xmax1) {
            return null;
        }

        const xmin1 = Math.min(p10.x, p11.x);
        const xmax0 = Math.max(p00.x, p01.x);
        if (xmin1 > xmax0) {
            return null;
        }

        const ymin0 = Math.min(p00.y, p01.y);
        const ymax1 = Math.max(p10.y, p11.y);
        if (ymin0 > ymax1) {
            return null;
        }

        const ymin1 = Math.min(p10.y, p11.y);
        const ymax0 = Math.max(p00.y, p01.y);
        if (ymin1 > ymax0) {
            return null;
        }

        const v0 = this.getLineABC(p00, p01);
        const v1 = this.getLineABC(p10, p11);
        const p = this.getLineABCIntersection(v0, v1);
        v0.destroy();
        v1.destroy();

        let ok = false;
        do {
            if (isNaN(p.x)) {
                break;
            }

            const lx = p.x - tolerance;
            if (lx > xmax0 || lx > xmax1) {
                break;
            }

            const rx = p.x + tolerance;
            if (rx < xmin0 || rx < xmin1) {
                break;
            }

            const by = p.y - tolerance;
            if (by > ymax0 || by > ymax1) {
                break;
            }

            const ty = p.y + tolerance;
            if (ty < ymin0 || ty < ymin1) {
                break;
            }

            ok = true;
        } while (false);

        if (ok) {
            return p;
        }
        else {
            p.destroy();
            return null;
        }
    }


    /**
     * 获取线段集自交点
     * @param segments 
     * @param callback 
     */
    public static getSegmentsIntersections(segments: Vec2[], callback: (idx1: number, idx2: number, point: Vec2) => boolean): void {
        if (!segments) {
            return;
        }

        const count = segments.length - 1;
        let section: Vec2 = null;

        for (let i = 0; i < count; i++) {
            for (let j = i + 2; j < count; j++) {
                section = this.getSegmentPointIntersection(segments[i], segments[i + 1], segments[j], segments[j + 1]);
                if (section && callback(i, j, section)) {
                    return;
                }
            }
        }
    }


    /**
     * 获取两个线段集的交点
     * @param src 
     * @param dst 
     */
    public static getLinesIntersections(src: Line[], dst: Line[]): Vec2[] | null {
        if (!src || !dst) {
            return null;
        }
        if (src.length > dst.length) {
            const t = src;
            src = dst;
            dst = t;
        }

        const lenDst = dst.length;

        let j: number;
        let p: Vec2;
        let l0: Line;
        let sections: Vec2[] = null;

        for (let i = 0, len = src.length; i < len; i++) {
            l0 = src[i];
            for (j = 0; j < lenDst; j++) {
                p = l0.intersection(dst[j]);
                if (p) {
                    if (!sections) {
                        sections = [];
                    }
                    sections.push(p);
                }
            }
        }

        return sections;
    }
}