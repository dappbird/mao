import { ISync } from "./ISync";

/**
 * 事件发生器接口
 */
export interface IEventEmitter {
    /**添加监听 */
    on: (type: string, listener: Function, caller?: any) => void;
    /**移除监听 */
    off: (type: string, listener?: Function) => void;
    /**移除指定对象的所有监听 */
    offAll: (caller: any, type?: string) => void;
    /**广播事件 */
    emit: (type: string, ...args: any[]) => void;
    /**释放 */
    destroyEventEmitter: () => void;
}

/**默认实现的事件分发器 */
export class EventEmitter implements IEventEmitter {
    /**默认ID */
    private static eventEmitterId = 0;

    /**事件ID前缀 */
    protected eventIdPrefix: string;
    /**事件名 */
    private _eventEmitterTypeNames: string[];

    protected constructor() {
        this.resetEventIdPrefix();
    }

    public destroyEventEmitter(): void {
        const list = this._eventEmitterTypeNames;
        if (list) {
            for (let i = list.length - 1; i >= 0; i--) {
                this.off(list[i]);
            }
            list.length = 0;
        }
    }

    /**重置事件前缀 */
    public resetEventIdPrefix(): void {
        this.destroyEventEmitter();
        this.eventIdPrefix = undefined;
    }

    public on(type: string, listener: Function, caller?: any): void {
        let list = this._eventEmitterTypeNames;
        if (!list) {
            list = this._eventEmitterTypeNames = new Array<string>();
        }
        if (!this.eventIdPrefix) {
            this.eventIdPrefix = (++EventEmitter.eventEmitterId) + '~~~EventEmitter_';
        }

        const fullType = this.eventIdPrefix + type;

        if (list.indexOf(fullType) === -1) {
            list.push(fullType);
        }
        ISync.on(fullType, caller, listener, true);
    }

    public off(type: string, listener?: Function, caller?: any): void {
        if (this.eventIdPrefix) {
            ISync.off(this.eventIdPrefix + type, caller, listener);
        }
    }

    public offAll(caller: any, type?: string): void {
        if (this.eventIdPrefix) {
            ISync.off(this.eventIdPrefix + type, caller);
        }
    }

    public emit(type: string, ...args: any[]): void {
        if (this.eventIdPrefix) {
            ISync.dispatch(this.eventIdPrefix + type, ...args);
        }
    }
}