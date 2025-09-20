import { HashMap } from "../struct/HashMap";
import { ITimer } from "../timer/ITimer";

/**
 * 自动回收对象
 */
export abstract class AutoRecoverObject {

    /**已释放 */
    protected _destroyed = false;
    /**自动回收 */
    protected _autoRecover = false;

    /**释放 */
    public destroy(): boolean {
        if (this._destroyed) {
            return false;
        }
        this._destroyed = true;
        if (this._autoRecover) {
            this._autoRecover = false;
            AutoRecover.remove(this);
        }
        return true;
    }

    /**重置 */
    protected reset(): this {
        this._destroyed = false;
        return this;
    }

    /**
     * 自动释放
     * @param delay > 0-自动延迟帧数 <= 0取消(立刻释放)，默认为1
     */
    public autoRecover(delay = 1): this {
        if (delay > 0) {
            this._autoRecover = true;
            AutoRecover.add(this);
        }
        else {
            AutoRecover.remove(this);
            this._autoRecover = false;
        }
        return this;
    }
}


/**
 * 自动回收
 */
export abstract class AutoRecover {
    /**集合标志 */
    private static readonly LIST_KEY = '~~api_utils_AutoRecover_list_k_';
    /**数组标志 */
    private static readonly ID_KEY = '~~api_utils_AutoRecover_id_k_';

    /**自释放ID */
    private static AUTO_RECOVER_ID = 0;
    /**已执行释放的帧 */
    private static recoverFrameIndex = 0;
    /**映射表 */
    private static recoverMap: HashMap<number, any[]>;


    /**回收 */
    private static recover(): void {
        const curFrame = ITimer.getFrame();
        if (this.recoverFrameIndex >= curFrame) {
            return;
        }
        this.recoverFrameIndex = curFrame;

        if (!this.recoverMap) {
            this.recoverMap = new HashMap<number, any[]>();
            ITimer.frameLoop(1, this, this.recover);
        }

        const ks = this.recoverMap.getKeys();
        if (ks.length <= 0) {
            return;
        }

        //执行释放
        if (ks[0] < 1) {
            const list = this.recoverMap.remove(ks[0]);
            for (const p in list) {
                const item = list[p];
                if (item && item.destroy) {
                    item.destroy();
                }
            }
        }

        //释放延迟时间递减
        for (let i = ks.length - 1; i >= 0; i--) {
            ks[i]--;
        }
    }


    /**
     * 添加自动释放
     * @param v 
     * @param delay 
     */
    public static add(v: any, delay = 1): void {
        if (!v) {
            return;
        }
        if (!v.destroy) {
            console.error('auto recover must have destroy method.');
            return;
        }

        this.recover();

        delay++;    //防止当前帧马上被释放

        let frameList = this.recoverMap.get(delay);
        if (!frameList) {
            frameList = [];
            this.recoverMap.put(delay, frameList);
        }

        let id = v[this.ID_KEY];
        if (!id) {
            id = v[this.ID_KEY] = ++this.AUTO_RECOVER_ID;
        }

        //从旧的移除
        let oldFrameList = v[this.LIST_KEY];
        if (oldFrameList) {
            delete oldFrameList[id];
        }

        //添加进新
        frameList[id] = v;
        v[this.LIST_KEY] = frameList;
    }


    /**移除自动释放 */
    public static remove(v: any): boolean {
        if (!v) {
            return false;
        }

        const frameList = v[this.LIST_KEY];
        if (!frameList) {
            return false;
        }

        const id = v[this.ID_KEY];
        if (!id) {
            return false;
        }

        delete v[this.LIST_KEY];
        delete frameList[id];

        return true;
    }
}