import { AsyncEventDispatcher } from "./AsyncEventDispatcher";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";

/**异步发布器 */
class IAsyncDispatcher extends AsyncEventDispatcher {
    public constructor() {
        super();
    }
}

/**异步事件 */
export abstract class IAsync {
    /**事件广播器 */
    private static dispatcher = new IAsyncDispatcher();

    /**广播事件 */
    public static dispatch(type: string, ...args: any[]): void {
        this.dispatcher.dispatch(type, args);
    }

    /**
     * 添加监听
     * @param type 
     * @param caller 
     * @param listener 返回true时移除
     * @param unique 
     */
    public static on(type: string, caller: any, listener: Function, unique = true): void {
        this.dispatcher.on(type, caller, listener, undefined, unique);
    }

    /**移除监听 */
    public static off(type: string, caller: any, listener?: Function): void {
        this.dispatcher.off(type, caller, listener);
    }

    /**移除监听 */
    public static offAllFunc(listener: Function, caller?: any): void {
        this.dispatcher.offAllFunc(listener, caller);
    }

    /**移除对象监听 */
    public static offCaller(caller: any): void {
        this.dispatcher.offAllCaller(caller);
    }

    /**移除类型监听 */
    public static offAll(type: string): void {
        this.dispatcher.offAll(type);
    }

    /**获取事件ID */
    public static getEventId(eventType: E_AsyncEvent): string {
        return '~~~event_async_' + eventType;
    }
}
