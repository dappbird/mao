import { ComplexNum } from "../../math/ComplexNum";
import { Formula } from "../../math/Formula";
import { Matrix } from "../../math/Matrix";
import { Vec2 } from "../../struct/Vec2";
import { Vec3 } from "../../struct/Vec3";
import { Line } from "../Line";


/**控制点类型 */
export const enum E_B2P_Type {
    /**起点 */
    Start,
    /**控制点 */
    Ctrl,
    /**终点 */
    End,
    /**枚举类型 */
    EnumCount
}

/**
 * 二阶贝塞尔曲线
 */
export class Bezier2 {
    /**点 */
    protected points: Vec2[];
    /**曲线矩阵 */
    protected matrix: Matrix;
    /**逆矩阵 */
    protected invertMatrix: Matrix;
    /**重新计算ABC */
    protected _needRecalculation = true;
    /**总长度 */
    protected _totalLength = 0;
    /**外圈顺时针 */
    protected _clockwise = false;

    //辅助计算参数
    private AX = 0;
    private BX = 0;
    private CX = 0;

    private AY = 0;
    private BY = 0;
    private CY = 0;

    private A = 0;
    private B = 0;
    private C = 0;
    private SA = 0;
    private SC = 0;
    private TEMP_3 = 0;
    private TEMP_7 = 0;

    public constructor() {
        this.matrix = null;
        this.invertMatrix = null;
        this.points = [];
        for (let i = E_B2P_Type.EnumCount - 1; i >= 0; i--) {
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
        this.destroyMatrix();
    }


    /**释放矩阵 */
    protected destroyMatrix(): void {
        if (this.matrix) {
            this.matrix.destroy();
            this.matrix = null;
        }

        if (this.invertMatrix) {
            this.invertMatrix.destroy();
            this.invertMatrix = null;
        }
    }


    /**
    * 克隆
    * @param out 
    */
    public clone(out?: Bezier2): Bezier2 {
        out = out || new Bezier2();
        out.setPointList(this.points);
        return out;
    }


    /**
     * 相等
     * @param b 
     * @param tolerance 
     */
    public equals(b: Bezier2, tolerance = 0): boolean {
        if (b !== this) {
            if (!b) {
                return false;
            }
            const ps0 = this.points;
            const ps1 = b.points;
            for (let i = ps0.length - 1; i >= 0; i--) {
                if (!ps0[i].equals(ps1[i], tolerance)) {
                    return false;
                }
            }
        }
        return true;
    }


    /**设置点 */
    public setPoint(type: E_B2P_Type, x: number | Vec2 | cc.Vec2, y?: number): this {
        const p = this.points[type];
        if (typeof (x) === 'number') {
            p.x = x;
            p.y = y || 0;
        }
        else {
            p.x = x.x;
            p.y = x.y;
        }

        this.needReCalculation();
        return this;
    }


    /**
     * 一次性设置所有点
     * @param points 
     */
    public setPointList(points: Vec2[] | cc.Vec2[]): this {
        if (!points || points.length < E_B2P_Type.EnumCount) {
            console.error('points length must be', E_B2P_Type.EnumCount);
            return this;
        }
        const ps = this.points;
        for (let i = ps.length - 1; i >= 0; i--) {
            ps[i].x = points[i].x;
            ps[i].y = points[i].y;
        }
        this.needReCalculation();
        return this;
    }


    /**获取参考点列表 */
    public getPointList(): Vec2[] {
        return this.points;
    }


    /**
     * 获取顶点(直接获取后通过 X Y 直接修改不会更新相关计算)
     * @param type E_B2P_Type
     */
    public getPoint(type: E_B2P_Type | number, copy = true): Vec2 {
        return copy ? Vec2.create().setTo(this.points[type]) : this.points[type];
    }


    /**
     * 点坐标
     * @param t 
     * @param out 
     */
    public getCurvePoint(t: number, out?: Vec2): Vec2 {
        out = out || Vec2.create();
        const p0 = this.points[E_B2P_Type.Start];
        if (t === 0) {
            return out.setTo(p0);
        }

        const p2 = this.points[E_B2P_Type.End];
        if (t === 1) {
            return out.setTo(p2);
        }

        const p1 = this.points[E_B2P_Type.Ctrl];
        const a = (1 - t) * (1 - t);
        const b = 2 * t * (1 - t);
        const c = t * t;

        out.x = a * p0.x + b * p1.x + c * p2.x;
        out.y = a * p0.y + b * p1.y + c * p2.y;

        return out;
    }


    /**
     * 匀速百分比的点坐标
     * @param t 
     * @param out 
     */
    public getUniformPoint(lt: number, out?: Vec2): Vec2 {
        const p0 = this.points[E_B2P_Type.Start];
        const p1 = this.points[E_B2P_Type.Ctrl];
        const p2 = this.points[E_B2P_Type.End];

        const t = this.invertL(lt);

        const a = (1 - t) * (1 - t);
        const b = 2 * t * (1 - t);
        const c = t * t;

        out = out || Vec2.create();
        out.x = a * p0.x + b * p1.x + c * p2.x;
        out.y = a * p0.y + b * p1.y + c * p2.y;

        return out;
    }


    /**
     * 位移
     * @param p cc.Vec2
     */
    public transformByPoint(p: Vec2 | cc.Vec2): this {
        return this.transform(p.x, p.y);
    }


    /**
     * 位移
     * @param x 
     * @param y 
     */
    public transform(x: number, y: number): this {
        const ps = this.points;
        for (let i = ps.length - 1; i >= 0; i--) {
            ps[i].x += x;
            ps[i].y += y;
        }
        this.needReCalculation();
        return this;
    }


    /**
     * 获取某点上的切线方程
     * @param t 0-1
     * @returns Vec3 ax + by + c = 0
     */
    public getTangent(t: number): Vec3 {
        const p0 = this.points[E_B2P_Type.Start];
        const p1 = this.points[E_B2P_Type.Ctrl];
        const p2 = this.points[E_B2P_Type.End];

        const s0 = Vec2.create(false).setTo(p0.x + (p1.x - p0.x) * t, p0.y + (p1.y - p0.y) * t);
        const s1 = Vec2.create(false).setTo(p1.x + (p2.x - p1.x) * t, p1.y + (p2.y - p1.y) * t);
        const r = Line.getLineABC(s0, s1);

        s0.destroy();
        s1.destroy();

        return r;
    }


    /**
     * 获取某点上的切线向量
     * @param t 0-1
     * @returns Vec2
     */
    public getTangentVector(t: number): Vec2 {
        const p0 = this.points[E_B2P_Type.Start];
        const p1 = this.points[E_B2P_Type.Ctrl];
        const p2 = this.points[E_B2P_Type.End];

        const s0 = Vec2.create(false).setTo(p0.x + (p1.x - p0.x) * t, p0.y + (p1.y - p0.y) * t);
        const s1 = Vec2.create(false).setTo(p1.x + (p2.x - p1.x) * t, p1.y + (p2.y - p1.y) * t);
        const r = Vec2.create().setTo(s1.x - s0.x, s1.y - s0.y);

        s0.destroy();
        s1.destroy();

        return r;
    }


    /**
     * 根据已知点，计算在曲线上的百分比
     * @param p 
     */
    public getPointT(p: Vec2 | cc.Vec2): number {
        return this.getT(p.x, p.y);
    }


    /**
     * 根据已知点的坐标，计算在曲线上的百分比
     * @param x 
     * @param y 
     */
    public getT(x: number, y: number, tolerance = 0.000001): number {

        this.reCalculation();

        const lx: ComplexNum[] = [];
        const ly: ComplexNum[] = [];
        Formula.calcSquareFormulaZero(this.AX, this.BX, -x + this.CX, lx);
        Formula.calcSquareFormulaZero(this.AY, this.BY, -y + this.CY, ly);

        const results: number[] = [];
        Formula.getRealSolutions(lx, results);
        Formula.getRealSolutions(ly, results);

        //真正解的肯定出现多次
        let t = -1;
        if (results.length === 1) {
            t = results[0];
        }
        else {
            for (let i = results.length - 1; i >= 0 && t === -1; i--) {
                const v = results[i];
                for (let j = i - 1; j >= 0; j--) {
                    if (Math.abs(v - results[j]) < tolerance) {
                        t = v;
                        break;
                    }
                }
            }
        }

        return t;
    }


    /**
     * 长度
     *  L(t) = Integrate[s[t], t]
        L(t_) = ((2*Sqrt[A]*(2*A*t*Sqrt[C + t*(B + A*t)] + B*(-Sqrt[C] + Sqrt[C + t*(B + A*t)])) + 
            (B^2 - 4*A*C) (Log[B + 2*Sqrt[A]*Sqrt[C]] - Log[B + 2*A*t + 2 Sqrt[A]*Sqrt[C + t*(B + A*t)]]))
                /(8* A^(3/2)));
     * @param t 
     */
    public getLength(t: number): number {
        if (t === 1 && this._totalLength > 0) {
            return this._totalLength;
        }

        this.reCalculation();

        const A = this.A;
        const B = this.B;
        const C = this.C;
        const SA = this.SA;
        const SC = this.SC;

        const temp1 = Math.sqrt(C + t * (B + A * t));
        const temp2 = (2 * A * t * temp1 + B * (temp1 - SC));
        const temp4 = Math.log(B + 2 * A * t + 2 * SA * temp1);
        const temp5 = 2 * SA * temp2;
        const temp6 = (B * B - 4 * A * C) * (this.TEMP_3 - temp4);
        const result = (temp5 + temp6) / this.TEMP_7;

        if (1 === t) {
            this._totalLength = result;
        }

        return result;
    }


    /**设置需要重新计算参数 */
    private needReCalculation(): this {
        this._needRecalculation = true;
        this.destroyMatrix();
        this._totalLength = -1;
        return this;
    }


    /**重新计算 */
    private reCalculation(): void {
        if (!this._needRecalculation) {
            return;
        }

        this._needRecalculation = false;

        const p0 = this.points[E_B2P_Type.Start];
        const p1 = this.points[E_B2P_Type.Ctrl];
        const p2 = this.points[E_B2P_Type.End];

        //判定外圈是顺时针还是逆时针
        const angle = Math.atan2(p1.y - p0.y, p1.x - p0.x) - Math.PI / 2; //顺时针
        const x = Math.cos(angle);
        const y = Math.sin(angle);
        const lx = p2.x - p1.x;
        const ly = p2.y - p1.y;
        this._clockwise = x * lx + y * ly < 0;

        //贝塞尔曲线x分量的3个系数 x = at^2 + bt + c
        const ax = p0.x - 2 * p1.x + p2.x;
        const bx = 2 * p1.x - 2 * p0.x;
        const cx = p0.x;

        //贝塞尔曲线y分量的3个系数 y = at^2 + bt + c
        const ay = p0.y - 2 * p1.y + p2.y;
        const by = 2 * p1.y - 2 * p0.y;
        const cy = p0.y;

        this.AX = ax;
        this.BX = bx;
        this.CX = cx;

        this.AY = ay;
        this.BY = by;
        this.CY = cy;

        this.A = 4 * (ax * ax + ay * ay);
        this.B = 4 * (ax * bx + ay * by);
        this.C = bx * bx + by * by;
        this.SA = Math.sqrt(this.A);
        this.SC = Math.sqrt(this.C);
        this.TEMP_3 = Math.log(this.B + 2 * this.SA * this.SC);
        this.TEMP_7 = 8 * Math.pow(this.A, 1.5);
    }


    /**速度函数 */
    public getSpeed(t: number): number {
        const v = Math.sqrt(this.A * t * t + this.B * t + this.C);
        return v;
    }


    /**
     * 通过匀速的比，求非匀速的比
     * @param t 
     */
    public invertL(t: number, tolerance = 0.000001): number {
        if (this._totalLength < 0) {
            this.getLength(1);
        }

        if (t === 0 || t === 1) {
            return t;
        }

        const l = this._totalLength * t;
        let t1 = t;
        let t2 = 0;

        do {
            t2 = t1 - (this.getLength(t1) - l) / this.getSpeed(t1);
            if (Math.abs(t1 - t2) < tolerance) {
                break;
            }
            t1 = t2;
        } while (true);

        return t2;
    }


    /**
     * 与线段的交点
     * @param line 
     * @param inSegment 线段内 false则判定直线
     * @param results 
     */
    public lineIntersections(line: Line, inSegment = false, results?: Vec2[]): Vec2[] {

        this.reCalculation();

        const ax = this.AX;
        const bx = this.BX;
        const cx = this.CX;

        const ay = this.AY;
        const by = this.BY;
        const cy = this.CY;

        //根据两点式求出的直线一般式系数
        line.reCalculation();
        const la = line.A;
        const lb = line.B;
        const lc = line.C;

        //At+Bt^2+C=0
        //一元二次方程的3个系数
        const sa = la * ax + lb * ay;
        const sb = la * bx + lb * by;
        const sc = la * cx + lb * cy + lc;

        results ? results.length = 0 : (results = []);

        const addt = (t: number) => {
            if (t >= 0 && t <= 1) {
                const x = ax * t * t + bx * t + cx;
                if (inSegment && !line.isXInSegment(x)) {
                    return;
                }
                const y = ay * t * t + by * t + cy;
                if (inSegment && !line.isYInSegment(y)) {
                    return;
                }
                results.push(Vec2.create().setTo(x, y));
            }
        };

        if (sa !== 0) {
            const delta = sb * sb - 4 * sa * sc;
            if (delta >= 0) {
                const sqrtDelta = Math.sqrt(delta);
                addt((-sb + sqrtDelta) / (2 * sa));
                addt((-sb - sqrtDelta) / (2 * sa));
            }
        }
        else if (sb !== 0) {
            addt(-sc / sb);
        }

        return results;
    }


    /**
     * 曲线交点
     * @param other 
     * @param result 
     */
    public bezier2Intersections(other: Bezier2, results?: Vec2[]): Vec2[] {
        //数据被更新的时候会释放旧矩阵
        if (!this.matrix) {
            const p0 = this.points[E_B2P_Type.Start];
            const p1 = this.points[E_B2P_Type.Ctrl];
            const p2 = this.points[E_B2P_Type.End];

            //端点连线的中点C
            const anchorCenterX = (p0.x + p2.x) / 2;
            const anchorCenterY = (p0.y + p2.y) / 2;
            //CG连线中点，也是抛物线的顶点O'
            const popiX = (anchorCenterX + p1.x) / 2;
            const popiY = (anchorCenterY + p1.y) / 2;

            //下面开始把对应的数值代入到矩阵中 
            const matrix = this.matrix = this.matrix || Matrix.create();
            matrix.a = p2.x - anchorCenterX;   //x方向的基向量CB
            matrix.b = p2.y - anchorCenterY;
            matrix.c = anchorCenterX - popiX;   //y方向的基向量O'C
            matrix.d = anchorCenterY - popiY;
            matrix.tx = popiX;
            matrix.ty = popiY;
            matrix.autoRecover(0);

            const invertMatrix = this.invertMatrix = matrix.clone(this.invertMatrix);
            invertMatrix.invert();
            invertMatrix.autoRecover(0);
        }

        const matrix = this.matrix;
        const invertMatrix = this.invertMatrix;

        //第一条贝塞尔曲线经过matrix基向量矩阵的逆矩阵变换后得到的一定是Y=X^2，现在我们同时把两条曲线都进行matrix的逆变换，则第一条将变为Y=X^2，而另一条则可以通过变换控制点的坐标重新生成，无需代入方程中进行计算
        const tP10 = invertMatrix.transformPoint(other.points[E_B2P_Type.Start], false);
        const tP11 = invertMatrix.transformPoint(other.points[E_B2P_Type.Ctrl], false);
        const tP12 = invertMatrix.transformPoint(other.points[E_B2P_Type.End], false);

        //贝塞尔曲线x分量的3个系数
        const ax = tP10.x - 2 * tP11.x + tP12.x;
        const bx = 2 * tP11.x - 2 * tP10.x;
        const cx = tP10.x;

        //贝塞尔曲线y分量的3个系数
        const ay = tP10.y - 2 * tP11.y + tP12.y;
        const by = 2 * tP11.y - 2 * tP10.y;
        const cy = tP10.y;

        //由Y=X^2和X=ax*t^2+bx*t+cx和Y=ay*t^2+by*t+cy，得到
        //ay*t^2+by*t+cy=(ax*t^2+bx*t+cx)^2
        //展开化简将获得一个四次方程，系数如下
        const fa = ax * ax;
        const fb = 2 * ax * bx;
        const fc = bx * bx + 2 * ax * cx - ay;
        const fd = 2 * bx * cx - by;
        const fe = cx * cx - cy;

        //用四次求根的类进行求解
        const resolutions = Formula.calcFourFormulaZero(fa, fb, fc, fd, fe);
        const realResolutions = Formula.getRealSolutions(resolutions);
        const p = Vec2.create(false);

        results ? results.length = 0 : (results = []);

        for (let i = 0, len = realResolutions.length; i < len; i++) {
            const t = realResolutions[i];
            if (t >= 0 && t <= 1) //是否在第一条曲线上
            {
                //算出在基向量矩阵逆变换后的交点
                p.x = ax * t * t + bx * t + cx;
                p.y = ay * t * t + by * t + cy;
                //第二条曲线在基向量逆矩阵变换后为Y=X^2，x的取值范围为-1到1
                if (Math.abs(p.x) <= 1) {
                    //交点是方程在基向量逆变换后求得，执行基向量矩阵的原始变换才能让结果恢复到变换前
                    results.push(matrix.transformPoint(p));
                }
            }
        }

        //及时回收
        p.destroy();
        tP10.destroy();
        tP11.destroy();
        tP12.destroy();

        return results;
    }


    /**
     * 绘制
     * @param g 
     */
    public draw(g: cc.Graphics): void {
        const p0 = this.points[E_B2P_Type.Start];
        const p1 = this.points[E_B2P_Type.Ctrl];
        const p2 = this.points[E_B2P_Type.End];
        g.moveTo(p0.x, p0.y);
        g.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
    }


    /**
     * 切分新的控制点 (德卡斯特里奥(De Casteljau’s)算法)
     * @param t 
     * @param save -1-保留前部分，0-保留全部，1-保留后半部分
     */
    public subdividing(t: number, save = -1): Bezier2 | Bezier2[] {
        //资源申请
        const prev: Vec2[] = [];
        const nextv: Vec2[] = [];

        const count = E_B2P_Type.EnumCount;
        const p = count - 1;

        for (let i = 0; i < count; i++) {
            prev[i] = Vec2.create();
            nextv[i] = Vec2.create().setTo(this.points[i]);
        }
        prev[0].setTo(nextv[0]);

        //p次迭代
        for (let i = 0; i < p; ++i) {
            for (let j = 0; j < p - i; j++) {
                nextv[j].x = (1 - t) * nextv[j].x + t * nextv[j + 1].x;
                nextv[j].y = (1 - t) * nextv[j].y + t * nextv[j + 1].y;
            }
            //左侧控制点为每次迭代的首点
            prev[i + 1].setTo(nextv[0]);
        }

        let result: Bezier2 | Bezier2[];

        if (save < 0) {
            result = new Bezier2().setPointList(prev);
        }
        else if (save > 0) {
            result = new Bezier2().setPointList(nextv);
        }
        else {
            result = [new Bezier2().setPointList(prev), new Bezier2().setPointList(nextv)];
        }

        //资源回收
        for (let i = 0; i < count; i++) {
            prev[i].destroy();
            nextv[i].destroy();
        }

        return result;
    }


    /**
     * 获取自适应的线段数量
     * @param segmentLength 
     */
    public getAutoFitSegmentsSize(segmentLength: number): number {
        const curveLength = this.getLength(1);
        const minv = Math.max(Math.round(curveLength / segmentLength), 11);
        return Math.min(minv, 53);
    }


    /**
     * 获取逼近线段，计算量小
     * @param segmentLength 线段长度
     * @param segmentNum 线段数量
     */
    public getLineSegmentsSimple(segmentLength: number, segmentNum = 0): Vec3[] {
        segmentNum = Math.floor(segmentNum);
        if (segmentNum <= 0) {
            segmentNum = this.getAutoFitSegmentsSize(segmentLength);
        }

        const dt = 1 / segmentNum;
        const temp1 = Vec2.create(false);
        const lastPoint = Vec2.create(false).setTo(this.points[0]);
        const list: Vec3[] = [];

        list.push(Vec3.create().setTo(lastPoint.x, lastPoint.y, 0));

        let t = dt;

        for (let i = 1; i <= segmentNum; i++, t += dt) {
            if (i === segmentNum) {
                t = 1;
            }

            const cp = this.getCurvePoint(t, temp1);
            const dx = cp.x - lastPoint.x;
            const dy = cp.y - lastPoint.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            list.push(Vec3.create().setTo(cp.x, cp.y, dist));

            lastPoint.x = cp.x;
            lastPoint.y = cp.y;
        }

        temp1.destroy();
        lastPoint.destroy();

        return list;
    }


    /**
     * 获取逼近线段(牛顿迭代法)
     */
    public getLineSegments(): Vec3[] {
        const list: Vec3[] = [];
        const temp1 = Vec2.create(false);
        const lastPoint = Vec2.create(false).setTo(this.points[0]);

        list.push(Vec3.create().setTo(lastPoint.x, lastPoint.y, 0));

        let st = 0;
        let et = 1;
        let length = 0;

        while (true) {
            const t = (st + et) / 2;
            const curveLen = this.getLength(t) - length;
            const curvePoint = this.getCurvePoint(t, temp1);
            const dx = curvePoint.x - lastPoint.x;
            const dy = curvePoint.y - lastPoint.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (curveLen - dist < 0.08) {
                if (t >= 1 - 0.0001) {
                    const p2 = this.points[2];
                    list.push(Vec3.create().setTo(p2.x, p2.y, dist));
                    break;
                }

                if (Math.abs(t - st) < 0.0001) {
                    et = 1;
                    length += curveLen;

                    lastPoint.setTo(curvePoint);
                    list.push(Vec3.create().setTo(curvePoint.x, curvePoint.y, dist));
                }

                st = t;
            }
            else {
                et = t;
            }
        }

        temp1.destroy();
        lastPoint.destroy();

        return list;
    }


    /**
     * 获取曲线平行点
     * @param t 
     * @param offset 平行距离 > 0往外 < 0往里
     * @param autoRecover 创建的点是否自释放
     * @param result 结果存储
     */
    public getParallelPoint(t: number, offset: number, autoRecover = true, result?: Vec2): Vec2 {
        this._needRecalculation && this.reCalculation();
        const p = this.getCurvePoint(t);
        const v = this.getTangentVector(t);
        const addAngle = Math.PI / 2;

        //判定是顺时针还是逆时针
        let angle = Math.atan2(v.y, v.x);
        if (offset > 0) {
            angle += this._clockwise ? -addAngle : addAngle;
        }
        else {
            offset = -offset;
            angle += this._clockwise ? addAngle : -addAngle;
        }

        const x = p.x + Math.cos(angle) * offset;
        const y = p.y + Math.sin(angle) * offset;

        result = result || Vec2.create(autoRecover);
        result.setTo(x, y);

        p.destroy();
        v.destroy();

        return result;
    }


    /**
     * 获取平行曲线的线段组合
     * @param segmentLength 
     * @param offset > 0往外  < 0往里
     * @param autoRecover 自释放节点
     * @param results 结果存储
     */
    public getParalleSegmentPoints(segmentLength: number, offset: number, autoRecover = true, results?: Vec2[]): Vec2[] {
        const segments: Vec2[] = results || [];

        if (offset > 0) {
            //增加夹角过大的中间节点
            const size = this.getAutoFitSegmentsSize(segmentLength);
            const dt = 1 / size;
            for (let i = 0; i <= size; i++) {
                segments.push(this.getParallelPoint(dt * i, offset, false));
            }

            //计算标准比率
            const p = Vec2.create(false);
            const lastp = Vec2.create(false);
            const initRate = 0.8;
            const minDist = 32;
            lastp.setTo(this.points[0]);

            let t = dt;
            let segmentIdx = 0;

            while (t < 1) {
                this.getCurvePoint(t, p);

                const dist0 = p.distance(lastp);
                const dist1 = segments[segmentIdx + 1].distance(segments[segmentIdx]);
                let rate = Math.min(Math.ceil(dist1 / dist0 * initRate), Math.round(dist1 / minDist));

                if (rate > 1) {
                    const addt = dt / rate;
                    for (let i = 1; i < rate; i++) {
                        segments.splice(segmentIdx + i, 0, this.getParallelPoint(t - dt + i * addt, offset, false));
                    }
                    segmentIdx += rate;
                }
                else {
                    segmentIdx++;
                }

                lastp.setTo(p.x, p.y);
                t += dt;
            }

            p.destroy();
            lastp.destroy();
        }
        else if (offset < 0) {
            //平移超过最大值
            const maxOffset = this.getParalleMaxOffset(segmentLength);
            if (-offset > maxOffset) {
                return segments;
            }

            //等t切分
            const size = this.getAutoFitSegmentsSize(segmentLength);
            const dt = 1 / size;
            for (let i = 0; i <= size; i++) {
                segments.push(this.getParallelPoint(dt * i, offset, false));
            }

            //过滤交叉点
            Line.getSegmentsIntersections(segments, (i: number, j: number, section: Vec2) => {
                segments[i + 1].setTo(section);
                for (let n = i + 2; n <= j; n++) {
                    segments[n].destroy();
                }
                const delCount = j - (i + 2) + 1;
                if (delCount > 0) {
                    segments.splice(i + 2, delCount);
                }
                return true;
            });
        }

        //点自释放
        if (autoRecover) {
            for (let i = 0, len = segments.length; i < len; i++) {
                segments[i].autoRecover();
            }
        }

        return segments;
    }


    /**
     * 平行曲线是否存在拐角
     * @param segmentLength 
     * @param offset 
     */
    public isParalleHaveCorner(segmentLength: number, offset = -1000): boolean {
        const size = this.getAutoFitSegmentsSize(segmentLength);
        if (size < 2) {
            return false;
        }

        const dt = 1 / size;
        const segments: Vec2[] = [];

        for (let i = 0; i <= size; i++) {
            segments.push(this.getParallelPoint(dt * i, offset, false) as Vec2);
        }

        //钝角判定
        let ldx = 0;
        let ldy = 0;
        let dx = 0;
        let dy = 0;
        let haveCorner = false;

        for (let i = 0, count = segments.length - 1; i < count; i++) {
            dx = segments[i + 1].x - segments[i].x;
            dy = segments[i + 1].y - segments[i].y;
            if (i > 0 && dx * ldx + dy * ldy < 0) {
                haveCorner = true;
                break;
            }
            ldx = dx;
            ldy = dy;
        }

        //交叉判定
        let haveSection = false;
        if (haveCorner) {
            Line.getSegmentsIntersections(segments, (i: number, j: number, section: Vec2) => {
                haveSection = true;
                return true;
            });
        }

        //释放
        for (let i = 0, len = segments.length; i < len; i++) {
            segments[i].destroy();
        }

        //存在钝角且没有交点
        return haveCorner && !haveSection;
    }


    /**
     * 获取平行曲线的最大位移，即无交叉
     * @param segmentLength 线段长度
     * @param maxOffset 需要的最大位移
     */
    public getParalleMaxOffset(segmentLength: number, maxOffset = 1000): number {
        let curv = 0;
        let minv = 0;
        let maxv = Math.abs(maxOffset);

        while (minv <= maxv) {
            curv = (minv + maxv) / 2;
            if (this.isParalleHaveCorner(segmentLength, -curv)) {
                maxv = curv - 1;
            }
            else {
                minv = curv + 1;
            }
        }

        return Math.floor(minv);
    }


    /**
     * 获取四分一圆的近似曲线控制点
     * @param center 
     * @param from 
     * @param to 
     * @param p0 
     * @param p1 
     */
    public static getQuarteCrircleCtrlPoints(center: cc.Vec3, from: cc.Vec3, to: cc.Vec3, p0: cc.Vec3, p1: cc.Vec3): void {
        const from2 = from.sub(center, Vec3.create());
        const to2 = from.sub(to, Vec3.create());

        //拟合公式
        const β = 0.0264731357562544;
        const θ = Math.acos(from2.dot(to2) / (from2.mag() * to2.mag()));
        const t = Math.tan(θ / 4);
        const λ = (4 * t / 3) * (1 - β * Math.pow(t, 4) / (1 + t * t));
        const r = λ * from2.mag();

        //由法线算切线
        const norm = from2.cross(to2, Vec3.create());                   // Vector3.Cross(from2, to2);
        const vp0 = norm.cross(from2, Vec3.create()).normalizeSelf();   //Vector3.Cross(norm, from2).normalized;
        const vp1 = norm.cross(to2, Vec3.create()).normalizeSelf();     //Vector3.Cross(norm, to2).normalized;

        from.add(vp0.mul(r, Vec3.create()), p0);  //    p0 = from + r * vp0;
        to.sub(vp1.mul(r, Vec3.create()), p1);    //    p1 = to - r * vp1;
    }


    /*
    二次贝塞尔曲线公式：B(t)=(1-t)^2P0+2t(1-t)P1+t^2P2，t∈[0,1]
    二次贝塞尔曲线导函数：y,=2((1-t)(P1-P0)+t(P2-P1))
    要让二次贝塞尔曲线过Pt点，则控制点应为Pc=2Pt-(P0+P2)/2
   */



}