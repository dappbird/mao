import { ApiUtils } from "../ApiUtils";


/**
 * 通用句柄
 */
export class ComHandler {
    /**句柄标识 */
    key: string = null;
    /**回调对象 */
    caller: any = null;
    /**回调函数 */
    method: Function = null;
    /**回调参数 */
    args: any[] = null;


    /**清空 */
    public destroy(): this {
        this.key = null;
        this.caller = null;
        this.method = null;
        this.args = null;
        return this;
    }


    /**
     * 执行一次
     * @param autoDestroy 
     * @returns 
     */
    public run(autoDestroy = false): any {
        return this.runWith(undefined, autoDestroy);
    }


    /**
     * 执行处理器，并携带额外数据。
     * @param data 附加的回调数据，可以是单数据或者Array(作为多参)
     * @param autoDestroy 执行完就清空
     */
    public runWith(data: any = undefined, autoDestroy = false): any {
        const caller = this.caller;
        if (ApiUtils.isDestroyed(caller)) {
            this.destroy();
            return;
        }

        const method = this.method;
        const args = this.args;

        if (autoDestroy) {
            this.destroy();
        }

        if (!method) {
            return;
        }

        let result: any;

        if (data === undefined) {
            if (args) {
                result = method.apply(caller, args);
            }
            else {
                result = method.call(caller);
            }
        }
        else if (args) {
            result = method.apply(caller, args.concat(data));
        }
        else {
            if (data.unshift) { //数组
                result = method.apply(caller, data);
            }
            else {
                result = method.call(caller, data);
            }
        }

        return result;
    }


    /**获取KEY */
    public static getHandlerKey(caller: any, method: Function): string {
        const cid = ApiUtils.getCallerHandlerId(caller);
        const mid = ApiUtils.getMethodHandlerId(method);
        return cid + '.' + mid;
    }
}