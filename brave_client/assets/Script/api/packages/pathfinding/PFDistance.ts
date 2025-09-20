import { Pool } from "../../utils/Pool";


/** 寻路系统-距离 */
export class PFDistance {
    /**权重(累积式) */
    protected weightList: number[];
    /**路径信息 */
    protected path: number[];
    /**总距离 */
    protected distance: number;
    /**已完成距离 */
    protected doneDistance: number;
    /**清空 */
    protected cleared = true;
    /**已释放 */
    protected _destroyed: boolean;

    /**构造函数 */
    private constructor() {
        this.weightList = new Array<number>();
        this.weightList.push(0);
        this.clear();
    }

    /**重新使用 */
    protected reuse(): void {
        this._destroyed = false;
    }

    /**释放 */
    public destroy(): void {
        if (!this._destroyed) {
            this._destroyed = true;
            this.clear();
            Pool.recoverByClass(this);
        }
    }

    /**清空信息 */
    public clear(): void {
        this.cleared = true;
        this.distance = 0;
        this.doneDistance = 0;
    }

    /**获取路径信息 */
    public getPath(): Array<number> | undefined {
        return this.cleared ? undefined : this.path;
    }

    /**
     * 重置路径
     * @param ps
     * @param gridSize 
     * @param sx 
     * @param sy 
     * @param tx 
     * @param ty 
     */
    public resetPath(path: Array<number>, gridSize: number, sx: number, sy: number, tx: number, ty: number): void {
        const count = path.length / 2;
        if (count < 2) {
            // console.error('path maybe error: length = ', path.length);
            return;
        }

        this.doneDistance = 0;

        //copy path datas
        let ps = this.path;
        if (!ps) {
            ps = this.path = new Array<number>();
        }
        ps.length = path.length;

        //展开路径
        ps[0] = sy;
        ps[1] = sx;
        ps[ps.length - 2] = ty;
        ps[ps.length - 1] = tx;
        for (let i = ps.length - 3; i >= 2; i--) {
            ps[i] = (path[i] + 0.5) * gridSize;
        }

        //求权重
        const weightList = this.weightList;
        weightList.length = count;

        for (let i = 1, idx = 2; i < count; i++, idx += 2) {
            const dy = ps[idx] - ps[idx - 2];
            const dx = ps[idx + 1] - ps[idx - 1];
            const d = Math.sqrt(dx * dx + dy * dy);
            weightList[i] = weightList[i - 1] + d;
        }

        const distance = this.distance = weightList[count - 1];

        //百分比
        weightList[count - 1] = 1;
        for (let i = count - 2; i >= 1; i--) {
            weightList[i] /= distance;
        }
    }

    /**
     * 添加完成距离
     * @param distance 
     */
    public addDoneDistance(distance: number, position: cc.Vec3): void {
        this.doneDistance += distance;
        if (position) {
            this.getPosition(position, this.doneDistance);
        }
    }

    /**
     * 获取完成距离
     */
    public getDoneDistance(): number {
        return this.doneDistance;
    }

    /**
     * 获取当前位置
     * @param point 返回值存储，无则新生成
     * @param distance 已行走距离 无则使用内部统计
     * @param dx 路径偏移x
     * @param dy 路径偏移Y
     */
    public getPosition(point?: cc.Vec3, distance?: number, dx = 0, dy = 0): cc.Vec3 {
        point = point || new cc.Vec3();
        if (distance === undefined) {
            distance = this.doneDistance;
        }

        const path = this.path;
        const ratio = distance / this.distance;

        if (ratio <= 0) {
            point.x = path[1];
            point.y = path[0];
        }
        else if (ratio >= 1) {
            point.x = path[path.length - 1];
            point.y = path[path.length - 2];
        }
        else {
            const weightList = this.weightList;
            for (let i = 1, len = weightList.length; i < len; i++) {
                if (ratio < weightList[i]) {
                    const idx = i * 2;
                    const endRatio = (ratio - weightList[i - 1]) / (weightList[i] - weightList[i - 1]);
                    point.y = path[idx - 2] + (path[idx] - path[idx - 2]) * endRatio;
                    point.x = path[idx - 1] + (path[idx + 1] - path[idx - 1]) * endRatio;
                    break;
                }
            }
        }

        if (dx) {
            point.x += dx;
        }
        if (dy) {
            point.y += dy;
        }
        point.z = ratio;

        return point;
    }

    /**获取路径信息 */
    public static create(): PFDistance {
        const dis: PFDistance = Pool.createByClass(PFDistance);
        dis.reuse();
        return dis;
    }
}