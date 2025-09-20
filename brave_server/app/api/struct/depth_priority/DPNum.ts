import { ITimer } from "../../timer/ITimer";
import { Pool } from "../../utils/Pool";
import { HashMap } from "../HashMap";
import { DPCallInfo } from "./DPCallInfo";
import { E_DPType } from "./E_DPType";


/**DP运算类型 */
export type DpNumType = E_DPType | ((lastDepthValue: number, depth: number, infoList: DPCallInfo[]) => number);



/**深度带优先权数值(Depth Priority Number)*/
export class DPNum {

    /**取值类型 */
    protected defaultDepthDpType: DpNumType = E_DPType.Sum;
    /**取值表 */
    protected depthDpTypeMap: HashMap<number, DpNumType> = null;
    /**数值来源 */
    protected senderMap = new HashMap<number, DPCallInfo[]>();
    /**数值去向 */
    protected recverMap = new HashMap<number, DPCallInfo[]>();
    /**缓存值 */
    protected cacheValueMap = new HashMap<number, number>();

    /**刷新深度 */
    protected needRefreshDepth = -1;
    /**刷新优先级*/
    protected needRefreshPriority = -1;

    /**在更新中 */
    private isInRefreshSend = false;
    /**更新到的层次 */
    private refreshDoneDepth = -1;

    /**重置 */
    protected reset(): void {
        this.needRefreshDepth = -1;
        this.needRefreshPriority = -1;
        this.isInRefreshSend = false;
        this.refreshDoneDepth = -1;
        this.setDepthDpType(E_DPType.Sum);
    }


    /**构造函数 */
    protected constructor() {
        this.reset();
    }


    /**释放 */
    public destroy(): void {
        this.clearSender();
        this.clearRecver();
        if (this.depthDpTypeMap) {
            this.depthDpTypeMap.clear();
        }
        this.reset();
        Pool.recoverByClass(this);
    }


    /**刷新数值 */
    public refresh(): void {
        this.refreshSend();
        this.refreshRecv();
    }


    /**
     * 设置刷新信息
     * @param depth 
     * @param priority 
     * @param autoRefreshLater 
     */
    public setRefresh(
        depth: number,
        priority = 0,
        autoRefreshLater = false
    ): void {
        if (this.needRefreshDepth < 0 || depth < this.needRefreshDepth) {
            this.needRefreshDepth = depth;
            this.needRefreshPriority = priority;
            if (autoRefreshLater) {
                ITimer.callLater(this, this.refresh);
            }
        }
        else if (this.needRefreshPriority < 0 || priority < this.needRefreshPriority) {
            this.needRefreshPriority = priority;
            if (autoRefreshLater) {
                ITimer.callLater(this, this.refresh);
            }
        }
    }


    /**
     * 获取指定深度的值
     * @param depth 默认最终层
     */
    public getV(depth?: number): number {

        if (depth === undefined || depth === null) {
            const ks = this.senderMap.getKeys();
            depth = (ks === undefined || ks.length === 0) ? 0 : ks[ks.length - 1];
        }

        //防止递归
        if (this.needRefreshDepth >= 0 && this.needRefreshDepth <= depth) {
            if (this.isInRefreshSend && this.refreshDoneDepth <= depth) {
                // console.error('error in MyDPNum.getV, maybe have logic error in update loop!!!');
            }
            else {
                this.refresh();
            }
        }

        //返回当前层的值            
        const v = this.cacheValueMap.get(depth);
        if (v !== null) {
            return v;
        }

        //没有当前层返回有值的上层
        const ks = this.cacheValueMap.getKeys();
        const vs = this.cacheValueMap.getValues();
        for (let i = ks.length - 1; i >= 0; i--) {
            if (ks[i] < depth) {
                return vs[i];
            }
        }

        return 0;
    }


    /**
     * 添加来源
     * @param depth 
     * @param method 
     * @param caller 
     * @param priority 
     * @param refreshImmediately 
     */
    public addSender(
        depth: number,
        method: () => number,
        caller?: any,
        priority = 0,
        refreshImmediately = true
    ): void {

        if (caller && DPNum.isDestroyed(caller)) {
            return;
        }

        if (method) {
            const map = this.senderMap;
            let list = map.get(depth);
            if (!list) {
                list = [] as DPCallInfo[];  //新的来源深度
                map.put(depth, list);
            }

            const info = Pool.createByClass(DPCallInfo) as DPCallInfo;
            info.caller = caller;
            info.func = method;
            info.priority = priority;

            if (typeof (method) !== 'function') {
                console.error('DPNum listener must be func');
            }

            //添加到列表
            let idx = -1;
            for (let i = list.length - 1; i >= 0; i--) {
                if (list[i].priority <= priority) {
                    idx = i;
                    break;
                }
            }
            if (idx === list.length - 1) {
                list.push(info);
            }
            else {
                list.splice(idx + 1, 0, info);
            }

            //更新刷新等级
            this.setRefresh(depth, priority);
        }

        if (refreshImmediately && this.needRefreshPriority >= 0) {
            this.refresh();
        }
    }


    /**
     * 清除来源
     * @param caller 
     * @param func 
     * @param depth 
     * @param priority 
     * @param refreshImmediately 
     */
    public removeSender(
        caller?: any,
        func?: Function,
        depth?: number,
        priority?: number,
        refreshImmediately = true
    ): void {

        const map = this.senderMap;
        const ks = map.getKeys();
        const vs = map.getValues();

        for (let i = vs.length - 1; i >= 0; i--) {
            const infoDepth = ks[i];
            if (depth !== undefined && depth !== null && depth !== infoDepth) {
                continue;
            }

            const list = vs[i];

            for (let j = list.length - 1; j >= 0; j--) {
                const info = list[j];
                if (caller !== undefined && caller !== null && caller !== info.caller) {
                    continue;
                }
                if (priority !== undefined && priority !== null && priority !== info.priority) {
                    continue;
                }
                if (func !== undefined && func !== null && func !== info.func) {
                    continue;
                }

                this.setRefresh(infoDepth, info.priority);
                list.splice(j, 1);
                info.destroy();
            }

            //此深度无任何来源，移除
            if (list.length <= 0) {
                map.remove(infoDepth);
            }
        }

        //刷新
        if (refreshImmediately && this.needRefreshPriority >= 0) {
            this.refresh();
        }
    }


    /**清除来源 */
    public clearSender(): void {
        const vs = this.senderMap.getValues();
        for (let i = vs.length - 1; i >= 0; i--) {
            const list = vs[i];
            for (let j = list.length - 1; j >= 0; j--) {
                list[j].destroy();
            }
        }
        this.senderMap.clear();
        this.cacheValueMap.clear();
        this.setRefresh(0);
    }


    /**刷新来源 */
    protected refreshSend(): void {
        const valueCache = this.cacheValueMap;
        const fromMap = this.senderMap;
        const fromKs = fromMap.getKeys();
        const fromVs = fromMap.getValues();

        //清空数据
        this.isInRefreshSend = true;
        this.refreshDoneDepth = -1;

        //移除没有任何来源的旧缓存
        {
            const cks = valueCache.getKeys();
            for (let i = cks.length - 1; i >= 0; i--) {
                if (!fromMap.get(cks[i])) {
                    valueCache.remove(cks[i]);
                }
            }
        }

        //进入计算
        for (let kidx = 0, klen = fromKs.length; kidx < klen; kidx++) {

            //检测不要更新的旧值
            const depth = fromKs[kidx];
            if (depth < this.needRefreshDepth) {
                const v = valueCache.get(depth);
                if (v !== null) {
                    this.refreshDoneDepth = depth;
                    continue;
                }
            }

            //重新计算层级值
            const list = fromVs[kidx];
            const depthDpType = this.getDepthDpType(fromKs[kidx]);
            let depthValue = 0;

            if (depthDpType instanceof Function) {
                depthValue = depthDpType(depthValue, fromKs[kidx], list);
            }
            else {
                if (kidx > 0) {
                    depthValue = this.getV(fromKs[kidx - 1]);
                }
                for (let infoIdx = 0, listLen = list.length; infoIdx < listLen; infoIdx++) {
                    const info = list[infoIdx];
                    const curValue = info.caller ? info.func.call(info.caller) : info.func();

                    switch (depthDpType) {
                        case E_DPType.Max:
                            if (infoIdx === 0 || depthValue < curValue) {
                                depthValue = curValue;
                            }
                            break;

                        case E_DPType.Min:
                            if (infoIdx === 0 || depthValue > curValue) {
                                depthValue = curValue;
                            }
                            break;

                        case E_DPType.And:
                            if (infoIdx === 0) {
                                depthValue = curValue;
                            }
                            else {
                                depthValue &= curValue;
                            }
                            break;

                        case E_DPType.Or:
                            if (infoIdx === 0) {
                                depthValue = curValue;
                            }
                            else {
                                depthValue |= curValue;
                            }
                            break;

                        case E_DPType.True:
                            if (curValue === true || curValue === 1) {
                                depthValue = 1;
                            }
                            break;

                        case E_DPType.False:
                            if (curValue === false || curValue === 0) {
                                depthValue = 0;
                            }
                            break;

                        case E_DPType.DirectSet:
                            depthValue = curValue;
                            break;

                        case E_DPType.Sum:
                        default:
                            depthValue += curValue;
                            break;
                    }
                }
            }

            //存储
            valueCache.put(depth, depthValue);
            this.refreshDoneDepth = depth;
        }

        //重置标志位
        this.needRefreshDepth = -1;
        this.needRefreshPriority = -1;
        this.isInRefreshSend = false;
    }


    /**
     * 来源为空
     * @returns 
     */
    public isSenderEmpty(): boolean {
        if (this.senderMap && this.senderMap.size() > 0) {
            return false;
        }
        return true;
    }


    /**
     * 添加去向
     * @param depth 
     * @param method 
     * @param caller 
     * @param priority 
     * @param callImmediately 
     */
    public addRecver(
        depth: number,
        method: (v: number) => void,
        caller?: any,
        priority = 0,
        callImmediately = true
    ): void {

        if (caller && DPNum.isDestroyed(caller)) {
            return;
        }
        if (!method) {
            return;
        }

        const map = this.recverMap;
        let list = map.get(depth);
        if (!list) {
            list = [] as DPCallInfo[];
            map.put(depth, list);
        }

        const info = Pool.createByClass(DPCallInfo) as DPCallInfo;
        info.caller = caller;
        info.func = method;
        info.priority = priority;

        if (typeof (method) !== 'function') {
            console.error('DPNum listener must be func');
        }

        //添加到列表
        let idx = -1;
        for (let i = list.length - 1; i >= 0; i--) {
            if (list[i].priority <= priority) {
                idx = i;
                break;
            }
        }
        if (idx === list.length - 1) {
            list.push(info);
        }
        else {
            list.splice(idx + 1, 0, info);
        }

        //马上回调
        if (callImmediately !== false) {
            const v = this.getV(depth);
            if (caller) {
                method.call(caller, v);
            }
            else {
                method(v);
            }
        }
    }


    /**
     * 移除去向
     * @param caller 
     * @param func 
     * @param depth 
     * @param priority 
     */
    public removeRecver(
        caller?: any,
        func?: Function,
        depth?: number,
        priority?: number
    ): void {

        const map = this.recverMap;
        const ks = map.getKeys();
        const vs = map.getValues();

        for (let listIdx = vs.length - 1; listIdx >= 0; listIdx--) {
            if (depth !== undefined && depth !== null && depth !== ks[listIdx]) {
                continue;
            }

            const list = vs[listIdx];

            for (let infoIdx = list.length - 1; infoIdx >= 0; infoIdx--) {
                const info = list[infoIdx];
                if (caller !== undefined && caller !== null && caller !== info.caller) {
                    continue;
                }
                if (priority !== undefined && priority !== null && priority !== info.priority) {
                    continue;
                }
                if (func !== undefined && func !== null && func !== info.func) {
                    continue;
                }
                list.splice(infoIdx, 1);
                info.destroy();
            }

            //此深度无任何去向，移除
            if (list.length <= 0) {
                map.remove(ks[listIdx]);
            }
        }
    }


    /**清空去向 */
    public clearRecver(): void {
        const vs = this.recverMap.getValues();
        for (let i = vs.length - 1; i >= 0; i--) {
            const list = vs[i];
            for (let j = list.length - 1; j >= 0; j--) {
                list[j].destroy();
            }
        }
        this.recverMap.clear();
    }


    /**刷新去向 */
    protected refreshRecv(): void {

        const map = this.recverMap;
        const toKs = map.getKeys();
        const toVs = map.getValues();

        for (let kidx = 0, toKLen = toKs.length; kidx < toKLen; kidx++) {
            const idx = toKs[kidx];
            const depthV = this.getV(idx) || 0;
            const infoList = toVs[kidx];

            for (let infoIdx = 0, toVLen = infoList.length; infoIdx < toVLen; infoIdx++) {
                const info = infoList[infoIdx];
                if (info.caller) {
                    info.func.call(info.caller, depthV);
                }
                else {
                    info.func(depthV);
                }
            }
        }
    }


    /**
     * 设置取值方式
     * @param type 类型
     * @param depth 深度 -1-代表默认
     */
    public setDepthDpType(
        type: DpNumType,
        depth = -1
    ): void {
        if (depth < 0) {
            this.defaultDepthDpType = type;
            this.setRefresh(0);
        }
        else {
            if (!this.depthDpTypeMap) {
                this.depthDpTypeMap = new HashMap<number, DpNumType>();
            }
            const oldType = this.depthDpTypeMap.put(depth, type);
            if (oldType !== type) {
                this.setRefresh(depth);
            }
        }
    }


    /**
     * 获取取值方式
     * @param depth 
     */
    public getDepthDpType(depth?: number): DpNumType {
        if (depth === null || depth === undefined || depth < 0) {
            return this.defaultDepthDpType;
        }
        if (this.depthDpTypeMap) {
            const v = this.depthDpTypeMap.get(depth);
            if (v !== null) {
                return v;
            }
        }
        return this.defaultDepthDpType;
    }


    /**创建 */
    public static create(): DPNum {
        return Pool.createByClass(DPNum);
    }


    /**
     * 已释放
     * @param caller 
     * @returns 
     */
    public static isDestroyed(caller: any): boolean {
        // return ApiUtils.isDestroyed(caller);
        if (caller) {
            const v = caller.destroyed;
            if (v === true || v === false) {
                return v;
            }
        }
        return false;
    }
}