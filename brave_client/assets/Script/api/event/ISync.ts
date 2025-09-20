import { E_SyncEvent } from "../../game/E_SyncEvent";
import { EventDispatcher, E_Type } from "./EventDispatcher";

/**同步发布器 */
class ISyncDispatcher extends EventDispatcher {
    public constructor() {
        super(E_Type.Sync);
    }
}

/**同步事件 */
export abstract class ISync {
    /**事件广播器 */
    private static dispatcher = new ISyncDispatcher();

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

    /**移除对象监听 */
    public static offCaller(caller: any): void {
        this.dispatcher.offAllCaller(caller);
    }

    /**移除类型监听 */
    public static offAll(type: string): void {
        this.dispatcher.offAll(type);
    }

    /**获取事件ID */
    public static getEventId(eventType: E_SyncEvent): string {
        return '~~~event_async_' + eventType;
    }
}
