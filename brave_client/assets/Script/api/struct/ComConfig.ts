import { HashMap } from "./HashMap";
import { ITimer } from "../timer/ITimer";


/**配置信息 */
export class ComConfig<U, T>  {
    /**默认值 */
    protected defaultV: T;
    /**特殊值 */
    protected specialVMap: HashMap<U, T>;
    /**取值回调 */
    protected getValueCallBack: (key: U, oldv: T) => T;
    /**设值回调 */
    protected valueUpdateCallBack: Function;

    /**
     * 配置信息
     * @param defaultV 默认值
     */
    public constructor(defaultV?: T) {
        if (defaultV !== undefined) {
            this.defaultV = defaultV;
        }
    }

    /**
     * 释放
     */
    public destroy(): void {
        this.getValueCallBack = undefined;
        if (this.specialVMap) {
            this.specialVMap.destroy();
            this.specialVMap = undefined;
        }
    }

    /**
     * 取值
     * @param key 
     */
    public getV(key: U): T {
        let v = this.defaultV;
        if (key !== undefined && this.specialVMap) {
            const spv = this.specialVMap.get(key);
            if (spv !== undefined && spv !== null) {
                v = spv;
            }
        }
        if (this.getValueCallBack) {
            v = this.getValueCallBack(key, v);
        }
        return v;
    }

    /**
     * 设值
     * @param v 
     * @param key 
     */
    public setV(v: T, key?: U): void {
        if (key === undefined) {
            this.defaultV = v;
        }
        else {
            if (!this.specialVMap) {
                this.specialVMap = new HashMap<U, T>();
            }
            this.specialVMap.put(key, v);
        }
        if (this.valueUpdateCallBack) {
            ITimer.callLater(this, this.valueUpdateCallBack);
        }
    }

    /**
     * 设置值修改回调
     * @param callback 
     */
    public setValueUpdateCallback(callback: Function): void {
        this.valueUpdateCallBack = callback;
    }

    /**
     * 设置取值回调
     * @param callback 
     */
    public setGetVCallback(callback: (key: U, oldv: T) => T): void {
        this.getValueCallBack = callback;
    }
}