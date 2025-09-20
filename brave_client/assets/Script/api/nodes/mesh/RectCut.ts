
/**
 * 矩形切割
 */
export class RectCut {

    /**多边形 (点顺时针)*/
    protected polygons: cc.Vec2[][];
    /**切割线 */
    protected lineSegments: cc.Vec2[][];
    /**资源 */
    protected asset: cc.SpriteFrame;
    /**切割完毕 */
    protected _cutDoneCount = 0;
    /**更新序号 */
    protected _updateIndex = 0;

    /**U开始 */
    protected su = 0;
    /**u变化量 */
    protected sv = 0;
    /**v开始 */
    protected du = 0;
    /**v变化量 */
    protected dv = 0;


    /**
     * 切割
     * @param asset 
     */
    public constructor(asset: cc.SpriteFrame = null) {
        this.polygons = [];
        this.lineSegments = [];
        this.asset = asset;
        this.clearAll();
    }


    /**释放 */
    public destroy(): void {
        this.polygons = null;
        this.lineSegments = null;
        if (this.asset) {
            this.asset.decRef();
            this.asset = null;
        }
    }


    /**
     * 获取切割线
     */
    public getLineSegments(): cc.Vec2[][] {
        return this.lineSegments;
    }


    /**
     * 获取多边形
     */
    public getPolygons(): cc.Vec2[][] {
        this.update();
        return this.polygons;
    }


    /**
     * 多边形数量
     */
    public getPolygonSize(): number {
        this.update();
        return this.polygons ? this.polygons.length : 0;
    }


    /**
     * 清空所有
     */
    public clearAll(): void {
        this._updateIndex++;
        this.lineSegments.length = 0;
        this.clearPolygons();
    }


    /**清空多边形 */
    protected clearPolygons(): void {
        const asset = this.asset;
        if (!asset) {
            return;
        }

        const uv: number[] = (asset as any).uv;
        if (!uv) {
            return;
        }

        const offset = asset.getOffset();
        if (offset.x !== 0 || offset.y !== 0) {
            const size = asset.getOriginalSize();
            const rect = asset.getRect();
            this.su = 0.5 + (offset.x - rect.width / 2) / size.width;
            this.sv = 0.5 + (offset.y - rect.height / 2) / size.height;
            this.du = rect.width / size.width;
            this.dv = rect.height / size.height;
        }
        else {
            this.su = 0;
            this.du = 1;
            this.sv = 0;
            this.dv = 1;
        }

        //确认范围
        const minx = this.su;
        const maxx = this.su + this.du;
        const miny = this.sv;
        const maxy = this.sv + this.dv;

        //初始多边形不变
        if (this.polygons.length > 0) {
            const polyon = this.polygons[0];
            if (polyon[0].x === minx
                && polyon[0].y === miny
                && polyon[1].x === maxx
                && polyon[2].y === maxy) {
                return;
            }
        }

        //需要重新切割
        this.polygons.length = 0;
        this._cutDoneCount = 0;

        //生成第一个多边形
        this.polygons[0] = [
            cc.v2(minx, miny),
            cc.v2(maxx, miny),
            cc.v2(maxx, maxy),
            cc.v2(minx, maxy)
        ];
    }


    /**
     * 获取精灵对象
     */
    public getAsset(): cc.SpriteFrame {
        return this.asset;
    }


    /**
     * 设置资源
     * @param asset 
     */
    public setAsset(asset: cc.SpriteFrame): this {
        if (this.asset !== asset) {
            if (this.asset) {
                this.asset.decRef();
            }
            if (asset) {
                asset.addRef();
            }
            this.asset = asset;
            this.clearPolygons();
        }
        return this;
    }


    /**
     * 添加切割线
     * @param p0 
     * @param p1 
     * @param tolerance 
     */
    public addLineSegment(p0: cc.Vec2, p1: cc.Vec2): void {
        this._updateIndex++;
        this.lineSegments.push([cc.v2(p0), cc.v2(p1)]);
    }


    /**
     * 切割多边形
     * @param p0 
     * @param p1 
     */
    protected cutPolygons(p0: cc.Vec2, p1: cc.Vec2, tolerance = 0.0000001): void {
        const list = this.polygons;

        for (let i = list.length - 1; i >= 0; i--) {
            const polygon = list[i];
            const len = polygon.length;

            //find intersection
            let s0: cc.Vec2;
            let s1: cc.Vec2;
            let s0Prev = -1;
            let s1Prev = -1;
            let s0IsPoint = false;
            let s1IsPoint = false;

            for (let j = 0; j < len; j++) {
                const tp0 = polygon[j];
                const tp1 = polygon[(j === len - 1) ? 0 : (j + 1)];
                const intersection = RectCut.getSegmentPointIntersection(p0, p1, tp0, tp1);
                if (!intersection) {
                    continue;
                }

                const isTp0 = Math.abs(tp0.x - intersection.x) < tolerance && Math.abs(tp0.y - intersection.y) < tolerance;
                const isTp1 = !isTp0 && Math.abs(tp1.x - intersection.x) < tolerance && Math.abs(tp1.y - intersection.y) < tolerance;
                const prev = isTp1 ? (j + 1) : j;
                const isPoint = isTp0 || isTp1;

                if (s0) {
                    s1 = intersection;
                    s1Prev = prev;
                    s1IsPoint = isPoint;
                    break;
                }
                else {
                    s0 = intersection;
                    s0Prev = prev;
                    s0IsPoint = isPoint;
                }
            }

            if (!s1) {
                continue;
            }

            //add 2 new
            const new1 = [];
            const new2 = [];
            list.push(new1, new2);

            for (let j = 0; j < len; j++) {
                const tp = polygon[j];
                if (j < s0Prev || j > s1Prev) {
                    new1.push(tp);
                }
                else if (j === s0Prev) {
                    new1.push(tp);
                    if (s0IsPoint) {
                        new2.push(tp);
                    }
                    else {
                        new1.push(s0);
                        new2.push(s0);
                    }
                }
                else if (j < s1Prev) {
                    new2.push(tp);
                }
                else {
                    new2.push(tp);
                    if (s1IsPoint) {
                        new1.push(tp);
                    }
                    else {
                        new1.push(s1);
                        new2.push(s1);
                    }
                }
            }

            //del old
            list.splice(i, 1);
        }
    }


    /**
     * 更新
     */
    public update(tolerance = 0.0000001): void {
        const segments = this.lineSegments;
        const len = segments.length;

        if (this._cutDoneCount < len) {
            for (let i = this._cutDoneCount; i < len; i++) {
                const segment = segments[i];
                this.cutPolygons(segment[0], segment[1], tolerance);
            }
            this._cutDoneCount = len;
        }
    }


    /**更新序号 */
    public get updateIndex() {
        return this._updateIndex;
    }


    /**
     *  绘制
     * @param g 
     * @param size 
     */
    public drawForTest(g: cc.Graphics, size = 200): void {
        const list = this.polygons;
        this.update();

        for (let i = list.length - 1; i >= 0; i--) {
            const polygon = list[i];
            const len = polygon.length;

            for (let j = 0; j < len; j++) {
                const p = polygon[j];

                if (j === 0) {
                    g.moveTo(p.x * size, p.y * size);
                }
                else {
                    g.lineTo(p.x * size, p.y * size);
                    if (j === len - 1) {
                        g.lineTo(polygon[0].x * size, polygon[0].y * size);

                        const idx = i % 3;
                        g.strokeColor = idx === 0 ? cc.Color.RED : (idx === 1 ? cc.Color.GREEN : cc.Color.BLUE);
                        g.stroke();
                    }
                }
            }
        }
    }


    /**
     * 线段的交点
     * @param p00 
     * @param p01 
     * @param p10 
     * @param p11 
     * @param tolerance 
     */
    protected static getSegmentPointIntersection(p00: cc.Vec2, p01: cc.Vec2, p10: cc.Vec2, p11: cc.Vec2, tolerance = 0.0000001): cc.Vec2 | null {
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

        if (!p) {
            return null;
        }

        const lx = p.x - tolerance;
        if (lx > xmax0 || lx > xmax1) {
            return null;
        }

        const rx = p.x + tolerance;
        if (rx < xmin0 || rx < xmin1) {
            return null;
        }

        const by = p.y - tolerance;
        if (by > ymax0 || by > ymax1) {
            return null;
        }

        const ty = p.y + tolerance;
        if (ty < ymin0 || ty < ymin1) {
            return null;
        }

        return p;
    }


    /**
     * 直线参数（ax + by + c = 0）
     * @param p0 
     * @param p1 
     */
    protected static getLineABC(p0: cc.Vec2, p1: cc.Vec2): cc.Vec3 {
        // const n = cc.v2(p1.x - p0.x, p1.y - p0.y).normalizeSelf();
        // return cc.v3(n.y, -n.x, n.x * p0.y - n.y * p0.x);
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        return cc.v3(dy, -dx, dx * p0.y - dy * p0.x);
    }


    /**
     * 求两直线的交点(平行返回null)
     * @param v1 直线1的ABC方程式
     * @param v2 直线2的ABC方程式
     * @param result 结果存放
     */
    protected static getLineABCIntersection(v1: cc.Vec3, v2: cc.Vec3): cc.Vec2 | null {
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
                return null;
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
                return null;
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

        return cc.v2(x, y);
    }


    /**
     * 处理图集的UVS
     * @param uvs 
     * @param asset 
     * @returns [pos, indices, size]
     */
    public static processVertices(uvs: cc.Vec2[], cut: RectCut): [cc.Vec2[], number[], cc.Size] {
        const asset: cc.SpriteFrame = cut.asset;
        if (!asset) {
            return;
        }

        const assetUV: number[] = (asset as any).uv;
        if (!assetUV) {
            return;
        }

        //pos
        const rect = asset.getOriginalSize();
        const w = rect.width;
        const h = rect.height;
        const pos: cc.Vec2[] = [];

        let minx = 0;
        let maxx = 0;
        let miny = 0;
        let maxy = 0;

        for (let i = 0, len = uvs.length; i < len; i++) {
            const p = uvs[i];
            const x = p.x * w;
            const y = p.y * h;
            pos.push(cc.v2(x, y));
            if (i === 0) {
                minx = maxx = x;
                miny = maxy = y;
            }
            else {
                if (x < minx) {
                    minx = x;
                }
                else if (x > maxx) {
                    maxx = x;
                }

                if (y < miny) {
                    miny = y;
                }
                else if (y > maxy) {
                    maxy = y;
                }
            }
        }

        //offset
        const dx = (maxx + minx) / 2;
        const dy = (maxy + miny) / 2;
        for (let i = 0, len = pos.length; i < len; i++) {
            const p = pos[i];
            p.x -= dx;
            p.y -= dy;
        }

        //inner uv
        if (cut.du !== 1) {
            const su = cut.su;
            const du = cut.du;
            for (let i = 0, len = uvs.length; i < len; i++) {
                const p = uvs[i];
                p.x = (p.x - su) / du;
            }
        }
        if (cut.dv !== 1) {
            const sv = cut.sv;
            const dv = cut.dv;
            for (let i = 0, len = uvs.length; i < len; i++) {
                const p = uvs[i];
                p.y = (p.y - sv) / dv;
            }
        }

        //texture uv
        if (asset.isRotated()) {
            const su = assetUV[0];
            const du = assetUV[4] - su;
            const sv = assetUV[1];
            const dv = assetUV[3] - sv;
            for (let i = 0, len = uvs.length; i < len; i++) {
                const p = uvs[i];
                const u = p.x;
                const v = p.y;
                p.x = su + du * v;
                p.y = sv + dv * u;
            }
        }
        else {
            const su = assetUV[0];
            const du = assetUV[2] - su;
            const sv = assetUV[5];
            const dv = assetUV[1] - sv;
            for (let i = 0, len = uvs.length; i < len; i++) {
                const p = uvs[i];
                p.x = su + du * p.x;
                p.y = sv + dv * p.y;
            }
        }

        //idxs
        const indices = [];
        for (let i = 1, len = pos.length - 1; i < len; i++) {
            indices.push(0, i, i + 1);
        }

        //size
        const size = cc.size(Math.round(maxx - minx), Math.round(maxy - miny));

        return [pos, indices, size];
    }
}