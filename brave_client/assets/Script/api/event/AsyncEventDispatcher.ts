import { ApiUtils } from "../utils/ApiUtils";
import { EventDispatcher, E_Type } from "./EventDispatcher";

/**异步事件基类*/
export abstract class AsyncEventDispatcher extends EventDispatcher {
    /**广播中 */
    protected inDispatch = false;
    /**执行回调中 */
    protected inRunCallList = false;
    /**调用缓存 */
    protected callDelayList: any[];


    /**构造函数 */
    protected constructor() {
        super(E_Type.Async);
        this.callDelayList = [];
    }

    /**执行回调队列 */
    protected runCallList(): void {
        const released = ApiUtils.Released;

        for (let i = 0; this.callDelayList && i < this.callDelayList.length; i++) {
            const list = this.callDelayList[i];
            if (!list) {
                continue;
            }

            const func = list[0] as Function;
            const args = list[1] as any[];

            if (released) {
                try {
                    func.apply(this, args);
                }
                catch (e) {
                    console.error(e);
                }
            }
            else {
                func.apply(this, args);
            }
        }

        if (this.callDelayList) {
            this.callDelayList.length = 0;
        }
    }

    public destroy(): void {
        if (this.destroyed) {
            return;
        }

        if (this.inDispatch) {
            const list = [];
            list.push(this.destroy);
            this.callDelayList.push(list);
            return;
        }

        if (this.callDelayList) {
            this.callDelayList = null;
        }
        super.destroy();
    }

    public dispatch(type: string, data?: any): this {
        if (this.destroyed) {
            return this;
        }

        if (this.inDispatch) {
            const list = [];
            const args = [];
            args.push(type, data);
            list.push(this.dispatch, args);
            this.callDelayList.push(list);
            return this;
        }

        this.inDispatch = true;

        try {
            super.dispatch(type, data);
        }
        catch (e) {
            console.error(e);
        }
        finally {
            this.inDispatch = false;
        }

        //处理后续
        if (!this.inRunCallList && this.callDelayList.length > 0) {
            this.inRunCallList = true;
            this.runCallList();
            this.inRunCallList = false;
        }

        return this;
    }

    protected createListener(type: string, caller: any, listener: Function, args0: any[], once = false, offBefore = true): this {
        if (!this.destroyed) {
            if (this.inDispatch) {
                const list = [];
                const args = [];
                args.push(type, caller, listener, args0, once, offBefore);
                list.push(this.createListener, args);
                this.callDelayList.push(list);
            }
            else {
                super.createListener(type, caller, listener, args0, once, offBefore);
            }
        }
        return this;
    }

    public off(type: string, caller: any, listener?: Function, onceOnly = false): this {
        if (!this.destroyed) {
            if (this.inDispatch) {
                const list = [];
                const args = [];
                args.push(type, caller, listener, onceOnly);
                list.push(this.off, args);
                this.callDelayList.push(list);
            }
            else {
                super.off(type, caller, listener, onceOnly);
            }
        }
        return this;
    }

    public offAllCaller(caller: any): this {
        if (!this.destroyed) {
            if (this.inDispatch) {
                const list = [];
                const args = [];
                args.push(caller);
                list.push(this.offAllCaller, args);
                this.callDelayList.push(list);
            }
            else {
                super.offAllCaller(caller);
            }
        }
        return this;
    }

    public offAll(type?: string): this {
        if (!this.destroyed) {
            if (this.inDispatch) {
                const list = [];
                const args = [];
                args.push(type);
                list.push(this.offAll, args);
                this.callDelayList.push(list);
            }
            else {
                super.offAll(type);
            }
        }
        return this;
    }
}