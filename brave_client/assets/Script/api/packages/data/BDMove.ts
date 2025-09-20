import { Pool } from "../../utils/Pool";
import { DataList } from "./DataList";
import Vec2 = cc.Vec2;


/**演员数据 */
const enum E_BDMove {
    /**有效 */
    Active,
    /**x移动分量 */
    Dx,
    /**y移动分量 */
    Dy,
    /**已执行时间 */
    Dt,
    /**总时间 */
    Time,
    /**总距离 */
    Distance,
    /**延迟 */
    Delay,

    /**距离时间比 */
    DistanTimeRate,

    /**数量*/
    EnumCount
}


/** 战斗数据-移动信息*/
export class BDMove extends DataList {

    private constructor() {
        super();
    }

    /**重新使用 */
    protected reuse(): void {
        this.initData(E_BDMove.EnumCount);
    }

    /**释放 */
    public destroy(): boolean {
        if (!super.destroy()) {
            return false;
        }
        //回收
        Pool.recoverByClass(this);
    }

    /**剩余时长 */
    public getRemainingTime(): number {
        const dl = this.dataList;
        if (0 === dl[E_BDMove.Active]) {
            return 0;
        }
        const v = dl[E_BDMove.Delay] + dl[E_BDMove.Time] - dl[E_BDMove.Dt];
        return v;
    }

    /**设置无效 */
    public disActive(): void {
        const dl = this.dataList;
        dl[E_BDMove.Active] = 0;
    }

    /**
     * 设置新的移动
     * @param dx X偏移比
     * @param dy Y偏移比
     * @param distance 距离
     * @param time 总时间
     * @param dt 已走时间
     * @param delay 延迟(dt > 0时无效)
     */
    public setMove(dx: number, dy: number, distance: number, time: number, dt = 0, delay = 0): void {
        if (distance === 0
            || time < 0
            || (dx === 0 && dy === 0)) {
            this.disActive();
            return;
        }

        const dl = this.dataList;

        //变更方向
        if (distance < 0) {
            dx = -dx;
            dy = -dy;
            distance = -distance;
        }

        const dxy = Math.sqrt(dx * dx + dy * dy);

        dl[E_BDMove.Active] = 1;
        dl[E_BDMove.Dx] = dx / dxy;
        dl[E_BDMove.Dy] = dy / dxy;
        dl[E_BDMove.Dt] = dt;
        dl[E_BDMove.Time] = time;
        dl[E_BDMove.Distance] = distance;
        dl[E_BDMove.Delay] = dt === 0 ? delay : 0;
        dl[E_BDMove.DistanTimeRate] = time === 0 ? 0 : (distance / time);
    }

    /**
     * 更新
     * @param dt 
     * @param out 
     * @param added 直接在out累加
     */
    public update(dt: number, out: Vec2, added = true): boolean {
        const ds = this.dataList;
        if (0 === ds[E_BDMove.Active]) {
            return false;
        }

        //延迟处理
        if (ds[E_BDMove.Delay] > 0) {
            if (ds[E_BDMove.Delay] >= dt) {
                ds[E_BDMove.Delay] -= dt;
                return false;
            }
            dt -= ds[E_BDMove.Delay];
            ds[E_BDMove.Delay] = 0;
        }

        //时间到自动失效
        if (ds[E_BDMove.Dt] + dt >= ds[E_BDMove.Time]) {
            dt = ds[E_BDMove.Time] - ds[E_BDMove.Dt];
            this.disActive()
        }
        else {
            ds[E_BDMove.Dt] += dt;
        }

        //进入实际位移
        if (dt !== 0) {
            const dist = dt * ds[E_BDMove.DistanTimeRate];
            const dx = ds[E_BDMove.Dx] * dist;
            const dy = ds[E_BDMove.Dy] * dist;
            if (added) {
                out.x += dx;
                out.y += dy;
            }
            else {
                out.x = dx;
                out.y = dy;
            }
        }

        return true;
    }

    ///////////////////////////////////////////////////////////

    /**
     * 获取一个寻路系统
     */
    public static create(): BDMove {
        const sys: BDMove = Pool.createByClass(BDMove);
        sys.reuse();
        return sys;
    }
}
