import { E_AsyncEvent } from "../../../game/E_AsyncEvent";
import { IAsync } from "../../event/IAsync";

/**
 * 处理按键，部分界面需要知道按了其他组件
 */
export abstract class TouchEventCtrl {

    /**事件中 */
    public static get inTouching() {
        const bits = (cc as any).internal.inputManager._indexBitsUsed;
        return bits !== 0;
    }


    /**初始化 */
    public static init(): void {

        //事件分发
        {
            const sysDispatchEvent = cc.Node.prototype.dispatchEvent;
            cc.Node.prototype.dispatchEvent = function (event: cc.Event): void {
                if (TouchEventCtrl.cacheDispatchEventList) {
                    TouchEventCtrl._doDispatchEvent(this, event);
                }
                else {
                    sysDispatchEvent.call(this, event);
                }
            };
        }
    }


    /**
     * 更改事件分发函数
     */
    public static setSelfDoDispatchEvent(): void {
        if (!this.cacheDispatchEventList) {
            this.cacheDispatchEventList = [];
        }
    }

    /**事件列表缓存器 */
    private static cacheDispatchEventList: cc.Node[][] = null;

    /**
     * 广播事件
     * @param owner 
     * @param event 
     * @returns 
     */
    private static _doDispatchEvent(owner: any, event: any): void {
        //
        const _cachedArray = TouchEventCtrl.cacheDispatchEventList.pop() || [];

        //----------------------------
        event.target = owner;

        // Event.CAPTURING_PHASE
        _cachedArray.length = 0;
        owner._getCapturingTargets(event.type, _cachedArray);
        // capturing
        event.eventPhase = 1;
        for (let i = _cachedArray.length - 1; i >= 0; --i) {
            const target: any = _cachedArray[i];
            if (target._capturingListeners) {
                event.currentTarget = target;
                // fire event
                target._capturingListeners.emit(event.type, event, _cachedArray);
                // check if propagation stopped
                if (event._propagationStopped) {
                    _cachedArray.length = 0;
                    return;
                }
            }
        }
        _cachedArray.length = 0;

        // Event.AT_TARGET
        // checks if destroyed in capturing callbacks
        event.eventPhase = 2;
        event.currentTarget = owner;
        if (owner._capturingListeners) {
            owner._capturingListeners.emit(event.type, event);
        }
        if (!event._propagationImmediateStopped && owner._bubblingListeners) {
            owner._bubblingListeners.emit(event.type, event);
        }

        if (!event._propagationStopped && event.bubbles) {
            // Event.BUBBLING_PHASE
            owner._getBubblingTargets(event.type, _cachedArray);
            // propagate
            event.eventPhase = 3;
            for (let i = 0; i < _cachedArray.length; ++i) {
                const target: any = _cachedArray[i];
                if (target._bubblingListeners) {
                    event.currentTarget = target;
                    // fire event
                    target._bubblingListeners.emit(event.type, event);
                    // check if propagation stopped
                    if (event._propagationStopped) {
                        _cachedArray.length = 0;
                        return;
                    }
                }
            }
        }
        _cachedArray.length = 0;

        //------------------------------
        TouchEventCtrl.cacheDispatchEventList.push(_cachedArray);
    }
}