

/**
 * CatmullRom 插值
 */
export class CatmullRom {

    /**坐标点 */
    protected pts: cc.Vec2[] = null;
    /**0-均速路径曲线; 1-均速缓动曲线 */
    protected usage: 0 | 1 = 0;

    /**距离公式 */
    private funcsList: Function[][] = [];
    /**距离 */
    private distances: number[] = [];


    /**
     * 构造函数
     * @param pts 点
     * @param usage 0-均速路径曲线; 1-均速缓动曲线
     */
    public constructor(pts: cc.Vec2[], usage: 0 | 1) {
        this.pts = pts;
        this.usage = usage;

        const bClose = pts[0].equals(pts[pts.length - 1]);

        let sumDistance = 0;
        let p0: cc.Vec2 = null;
        let p1: cc.Vec2 = null;
        let p2: cc.Vec2 = null;
        let p3: cc.Vec2 = null;

        for (let i = 0, len = pts.length - 1; i < len; i++) {
            if (0 === i) {
                p0 = bClose ? pts[len - 1] : pts[0];
            }
            else {
                p0 = pts[i - 1];
            }

            p1 = pts[i];
            p2 = pts[i + 1];

            if (i === len - 1) {
                p3 = bClose ? pts[1] : pts[len];
            }
            else {
                p2 = pts[i + 2];
            }

            const funcs = [];
            this.funcsList.push(funcs);

            CatmullRom.curve(p0, p1, p2, p3, usage, funcs);
            sumDistance += CatmullRom.gaussLegendre(funcs[1], 0, 1);
            this.distances[i] = sumDistance;
        }
    }


    /**释放 */
    public destroy(): void {
        if (!this.pts) {
            return;
        }

        this.pts = null;

        const list = this.funcsList;
        if (list) {
            this.funcsList = null;
            for (let i = list.length - 1; i >= 0; i--) {
                const funcs = list[i];
                funcs[0] = null;
                funcs[1] = null;
            }
        }
    }


    /**
     * 计算坐标
     * @param t 
     * @param out 
     * @returns 
     */
    public lert(t: number, out = cc.v2()): cc.Vec2 {
        if (0 === t) {
            const tp = this.pts[0];
            out.x = tp.x;
            out.y = tp.y;
        }
        else if (1 === t) {
            const tp = this.pts[this.pts.length - 1];
            out.x = tp.x;
            out.y = tp.y;
        }
        else {
            const pts = this.pts;
            const distances = this.distances;
            const averDis = t * distances[pts.length - 2];   //平均距离
            let index = 0;
            let beyond = 0;
            let percent = 0;

            for (let i = 0, len = pts.length - 1; i < len; i++) {
                if (averDis < distances[i]) {
                    const preDis = i == 0 ? 0 : distances[i - 1];
                    index = i;
                    beyond = averDis - preDis;
                    percent = beyond / (distances[i] - preDis);
                    break
                }
            }

            //牛顿切线法求根
            const funcs = this.funcsList[index];
            let a = percent;
            let b = 0;

            //最多迭代6次
            for (let i = 0; i < 6; i++) {
                let actualLen = CatmullRom.gaussLegendre(funcs[1] as any, 0, a);
                b = a - (actualLen - beyond) / funcs[1](a);
                if (Math.abs(a - b) < 0.0001) {
                    break;
                }
                a = b;
            }

            return funcs[0](b, out);
        }

        return out;
    }


    /**
     * 基本样条线插值算法
     * @param p0 
     * @param p1 
     * @param p2 
     * @param p3 
     * @param usage 
     * @param out 
     * @returns 
     */
    private static curve(p0: cc.Vec2, p1: cc.Vec2, p2: cc.Vec2, p3: cc.Vec2, usage: 0 | 1, out: any[]): void {
        // 弹性
        const s = 0.5;
        //计算三次样条线函数系数

        const x1 = p0.x * -s + p1.x * (2 - s) + p2.x * (s - 2) + p3.x * s;
        const y1 = p0.y * -s + p1.y * (2 - s) + p2.y * (s - 2) + p3.y * s;

        const x2 = p0.x * 2 * s + p1.x * (s - 3) + p2.x * (3 - 2 * s) + p3.x * -s;
        const y2 = p0.y * 2 * s + p1.y * (s - 3) + p2.y * (3 - 2 * s) + p3.y * -s;

        const x3 = p0.x * -s + p2.x * s;
        const y3 = p0.y * -s + p2.y * s;

        // const b1 = p0.mtimes(-s).plus(p1.mtimes(2 - s)).plus(p2.mtimes(s - 2)).plus(p3.mtimes(s))
        // const b2 = p0.mtimes(2 * s).plus(p1.mtimes(s - 3)).plus(p2.mtimes(3 - 2 * s)).plus(p3.mtimes(-s))
        // const b3 = p0.mtimes(-s).plus(p2.mtimes(s))


        out[0] = (t: number, out = cc.v2()) => {                   //fx
            const x4 = p1.x;
            const y4 = p1.y;

            const a1 = 3 * t * t;
            const a2 = 2 * t;
            const a3 = t;

            out.x = x1 * a1 + x2 * a2 + x3 * a3 + x4;
            out.y = y1 * a1 + y2 * a2 + y3 * a3 + y4;

            return out;

            // const b4 = p1;
            // b1.mtimes(Math.pow(x, 3)).plus(b2.mtimes(Math.pow(x, 2))).plus(b3.mtimes(x)).plus(b4);
            // return out;
        };

        if (usage === 0) {
            out[1] = (t: number) => {               //ds
                const a1 = 3 * t * t;
                const a2 = 2 * t;
                const x = x1 * a1 + x2 * a2 + x3;
                const y = y1 * a1 + y2 * a2 + y3;
                return Math.sqrt(x * x + y * y);
                // let der = b1.mtimes(3 * Math.pow(t, 2)).plus(b2.mtimes(2 * t)).plus(b3);
                // return Math.sqrt(Math.pow(der.x, 2) + Math.pow(der.y, 2) + Math.pow(der.z, 2));
            };
        }
        else {
            out[1] = (t: number) => {               //dx
                return x1 * 3 * t * t + x2 * 2 * t + x3;
            };
        }
    }


    /** 
        //3次系数
        let GauFactor = {
            0.7745966692: 0.555555556,
            0: 0.8888888889
        }
    */

    /**比率数值 */
    private static GauFactorKeys = [0.9061798459, 0.5384693101, 0];
    /**比率数值 */
    private static GauFactorValues = [0.2369268851, 0.4786286705, 0.5688888889];


    /**
     * 计算长度
     * @param func 
     * @param t0 
     * @param t1 
     */
    private static gaussLegendre(func: (v: number) => number, t0: number, t1: number): number {
        const ks = this.GauFactorKeys;
        const vs = this.GauFactorValues;
        const dv = t1 - t0;
        const av = t0 + t1;
        let sum = 0;

        for (let i = 0, len = ks.length; i < len; i++) {
            const k = ks[i];
            if (k > 0) {
                const v0 = (dv * k + av) / 2;
                const v1 = (dv * -k + av) / 2;
                sum += (func(v0) + func(v1)) * vs[i];
            }
            else {
                const v = (dv * k + av) / 2;
                sum += func(v) * vs[i];
            }
        }

        return sum * (t1 - t0) / 2;
    }


    /**
     * 获取样条
     * @param points 
     * @param idx 
     * @param t 
     * @param out 
     * @returns 
     */
    public static getPoint(points: cc.Vec2[], idx: number, t: number, out = new cc.Vec2()): cc.Vec2 {
        const p0 = points[Math.max(idx - 1, 0)];
        const p1 = points[idx];
        const p2 = points[idx + 1];
        const p3 = points[Math.min(idx + 2, points.length - 1)];
        out.x = this.getV(p0.x, p1.x, p2.x, p3.x, t);
        out.y = this.getV(p0.y, p1.y, p2.y, p3.y, t);
        return out;
    }


    /**
    * 插值点
    * @param p0 
    * @param p1 
    * @param p2 
    * @param p3 
    * @param t 
    * @returns 
    */
    public static getV(p0: number, p1: number, p2: number, p3: number, t: number): number {
        const t2 = t * t;
        const t3 = t2 * t;
        const a = p1;
        const b = (p2 - p1) / 2;
        const c = (2 * p0 - 5 * p1 + 4 * p2 - p3) / 2;
        const d = (-p0 + 3 * p1 - 3 * p2 + p3) / 2;
        return a + b * t + c * t2 + d * t3;
    }





}