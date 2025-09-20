import { E_GameClientConfig } from '../../game/E_GameClientConfig';
import { ITimer } from '../timer/ITimer';
import { ApiUtils } from '../utils/ApiUtils';
import { Handler } from '../utils/handler/Handler';

/**同步类型 */
export const enum E_Type {
    /**常规（最多只有广播前已注册的回调可接收到信息） */
    Normal,
    /**同步，后面注册的也可以收到 */
    Sync,
    /**异步，可接收与否受注册时机控制*/
    Async
}

/**可调度事件基类*/
export abstract class EventDispatcher {
    /**已注册的回调 */
    protected _events: {} = null;
    /**同步类型 */
    protected _syncType: E_Type = 0;
    /**清空标志 */
    protected _removeTypes: string[] = null;


    /**构造函数 */
    protected constructor(type = E_Type.Normal) {
        this._syncType = type;
        this._events = {};
        this._removeTypes = [];
        ITimer.frameLoop(Math.floor(E_GameClientConfig.FPS / 3), this, this.clearDestroyedHandler);
    }

    /**已释放 */
    public get destroyed() {
        return this._events === null;
    }

    /**释放 */
    public destroy(): void {
        if (this.destroyed) {
            return;
        }

        const events = this._events;
        this._events = null;

        //回收
        for (let type in events) {
            const list = events[type] as Handler[];
            delete events[type];
            for (let i = 0, n = list.length; i < n; i++) {
                if (list[i]) {
                    list[i].recover();
                    list[i] = null;
                }
            }
        }
        this._removeTypes = null;
    }


    /**
     * 清空已释放的监听
     */
    private clearDestroyedHandler(): void {
        for (let type in this._events) {
            const list = this._events[type] as Handler[];
            if (!list || list.length === 0) {
                continue;
            }
            for (let i = list.length - 1; i >= 0; i--) {
                const handler = list[i];
                if (handler && handler.caller && ApiUtils.isDestroyed(handler.caller)) {
                    this.offAllCaller(handler.caller);
                }
            }
        }
    }


    /**是否为特定事件类型注册了任何侦听器*/
    public hasListener(type: string): boolean {
        if (this.destroyed) {
            return false;
        }
        if (!this._events[type]) {
            return false;
        }
        return true;
    }

    /**
     * 派发事件。
     * @param type	事件类型。
     * @param data	（可选）回调数据。<b>注意：</b>如果是需要传递多个参数 p1,p2,p3,...可以使用数组结构如：[p1,p2,p3,...] ；如果需要回调单个参数 p ，且 p 是一个数组，则需要使用结构如：[p]，其他的单个参数 p ，可以直接传入参数 p。
     * @return 此事件类型是否有侦听者，如果有侦听者则值为 true，否则值为 false。
     */
    public dispatch(type: string, data?: any): void {
        if (this.destroyed) {
            return;
        }

        const list = this._events[type] as Handler[];
        if (!list) {
            return;
        }

        let haveEmpty = false;

        switch (this._syncType) {
            case E_Type.Sync:
            case E_Type.Async:
                {
                    let i = 0;
                    let n = 0;
                    while (n < list.length) {
                        n = list.length;
                        for (; i < n; i++) {
                            if (this.runHandler(list, i, data)) {
                                haveEmpty = true;
                            }
                        }
                    }
                }
                break;

            default:
                {
                    for (let i = 0, n = list.length; i < n; i++) {
                        if (this.runHandler(list, i, data)) {
                            haveEmpty = true;
                        }
                    }
                }
                break;
        }

        if (haveEmpty) {
            this.addEmptyType(type);
        }
    }

    /**执行监听 */
    protected runHandler(list: Handler[], idx: number, data: any): boolean {
        const handler = list[idx];
        if (!handler) {
            return true;
        }
        if (handler.caller && ApiUtils.isDestroyed(handler.caller)) {
            this.offAllCaller(handler.caller);
            return true;
        }

        let empty = false;
        let id = 0;

        if (handler.once) {
            list[idx] = undefined;
            empty = true;
        }
        else {
            id = handler.getId();
        }

        const r = handler.runWith(data);
        if (true === r) {
            if (id > 0 && id === handler.getId()) {
                handler.recover();
            }
            list[idx] = undefined;
            empty = true;
        }
        else if (r !== false && r !== undefined) {
            console.error('event dispatcher may be wrong:', r);
        }

        return empty;
    }

    /**
     * 使用 EventDispatcher 对象注册指定类型的事件侦听器对象，以使侦听器能够接收事件通知。
     * @param type		事件的类型。
     * @param caller	事件侦听函数的执行域。
     * @param listener	事件侦听函数(返回true马上移除)
     * @param args		（可选）事件侦听函数的回调参数。
     * @return 此 EventDispatcher 对象。
     */
    public on(type: string, caller: any, listener: Function, args?: any[], offBefore = true): EventDispatcher {
        return this.createListener(type, caller, listener, args, false, offBefore);
    }

    /**
     * 使用 EventDispatcher 对象注册指定类型的事件侦听器对象，以使侦听器能够接收事件通知，此侦听事件响应一次后自动移除。
     * @param type		事件的类型。
     * @param caller	事件侦听函数的执行域。
     * @param listener	事件侦听函数。
     * @param args		（可选）事件侦听函数的回调参数。
     * @return 此 EventDispatcher 对象。
     */
    public once(type: string, caller: any, listener: Function, args?: any[], offBefore = true): EventDispatcher {
        return this.createListener(type, caller, listener, args, true, offBefore);
    }

    /**创建监听 */
    protected createListener(type: string, caller: any, listener: Function, args: any[], once: boolean, offBefore = true): this {
        if (this.destroyed) {
            return this;
        }

        if (offBefore) {
            this.off(type, caller, listener, once);
        }

        const events = this._events;
        let list = events[type] as Handler[];
        if (!list) {
            list = events[type] = [];
        }

        const handler = Handler.create(caller || this, listener, args, once);
        list.push(handler);
        return this;
    }

    /**
     * 从 EventDispatcher 对象中删除侦听器。
     * @param type		事件的类型。
     * @param caller	事件侦听函数的执行域。
     * @param method	事件侦听函数。
     * @param onceOnly	（可选）如果值为 true ,则只移除通过 once 方法添加的侦听器。
     * @return 此 EventDispatcher 对象。
     */
    public off(type: string, caller: any, method?: Function, onceOnly = false): this {
        if (this.destroyed) {
            return this;
        }

        const list = this._events[type] as Handler[];
        if (!list) {
            return this;
        }

        let haveEmpty = false;

        for (let i = 0, n = list.length; i < n; i++) {
            const handler = list[i];
            if (!handler) {
                haveEmpty = true;
                continue;
            }
            if ((!caller || handler.caller === caller)
                && (!method || handler.method === method)
                && (!onceOnly || handler.once)) {
                list[i] = undefined;
                handler.recover();
                haveEmpty = true;
            }
        }

        if (haveEmpty) {
            this.addEmptyType(type);
        }

        return this;
    }

    /**
     * 移除caller为target的所有事件监听
     * @param	caller caller对象
     */
    public offAllCaller(caller: any): this {
        if (caller && !this.destroyed) {
            for (let type in this._events) {
                this.off(type, caller);
            }
        }
        return this;
    }

    /**
     * 移除指定函数的监听
     * @param listener 
     * @param caller 
     */
    public offAllFunc(listener: Function, caller?: any): this {
        if (listener && !this.destroyed) {
            for (let type in this._events) {
                this.off(type, caller, listener);
            }
        }
        return this;
    }

    /**
     * 从 EventDispatcher 对象中删除指定事件类型的所有侦听器。
     * @param type	（可选）事件类型，如果值为 null，则移除本对象所有类型的侦听器。
     * @return 此 EventDispatcher 对象。
     */
    public offAll(type?: string): this {
        const events = this._events;
        if (!events) {
            return this;
        }

        if (type) {
            const list = events[type] as Handler[];
            if (list) {
                for (let i = 0, n = list.length; i < n; i++) {
                    const handler = list[i];
                    if (handler) {
                        list[i] = undefined;
                        handler.recover();
                    }
                }
                list.length = 0;
                this.addEmptyType(type);
            }
        }
        else {
            for (let type in events) {
                this.offAll(type);
            }
        }
        return this;
    }

    /**添加清空标志 */
    protected addEmptyType(type: string): void {
        if (!this._removeTypes) {
            return;
        }
        if (this._removeTypes.indexOf(type) === -1) {
            this._removeTypes.push(type);
            ITimer.callLater(this, this.removeEmptyHandler);
        }
    }

    /**清除空引用 */
    protected removeEmptyHandler(): void {
        const typeList = this._removeTypes;
        if (!typeList) {
            return;
        }

        const events = this._events;

        for (let i = 0, n = typeList.length; i < n; i++) {
            const type = typeList[i];
            const oldList = events[type] as Handler[];

            if (!oldList || oldList.length === 0) {
                continue;
            }

            let newList: Handler[];
            for (let j = 0, len = oldList.length; j < len; j++) {
                if (oldList[j]) {
                    if (!newList) {
                        newList = [];
                    }
                    newList.push(oldList[j]);
                    oldList[j] = undefined;
                }
            }

            if (newList) {
                events[type] = newList;
            }
            else {
                delete events[type];
            }
        }

        //清空标志表
        typeList.length = 0;
    }
}