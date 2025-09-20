
/**
 * 更新信息
 */
export class StructUpdateInfo {
    /**已释放*/
    protected _destroyed = false;
    /**更新信息 */
    public updateInfos: any[] = [];


    /**构建函数-私有，防止外部创建*/
    private constructor() {
    }


    /**释放 */
    public destroy(): void {
        if (this._destroyed) {
            return;
        }
        this._destroyed = true;

        this.updateInfos.length = 0;

        const pool = StructUpdateInfo.POOL;
        if (pool.indexOf(this) === -1) {
            pool.push(this);
        }
    }


    /**
     * 添加更新信息(重复添加以第一次为准)
     * @param idx 
     * @param k 
     * @param v 
     */
    public add(idx: number, k: number, v: any): void {
        const list = this.updateInfos;
        for (let i = 0, len = list.length; i < len; i += 3) {
            if (list[i] === idx && list[i + 1] === k) {
                return;
            }
        }
        list.push(idx, k, v);
    }


    /**
     * 获取信息
     * @param idx 
     * @param k 
     * @param autoRemove 
     * @returns 
     */
    public getV(idx: number, k: number, autoRemove = false): any {
        const list = this.updateInfos;
        for (let i = 0, len = list.length; i < len; i += 3) {
            if (list[i] === idx && list[i + 1] === k) {
                const v = list[i + 2];
                if (autoRemove) {
                    list.splice(i, 3);
                }
                return v;
            }
        }
        return null;
    }


    /**缓存池*/
    private static POOL: StructUpdateInfo[] = [];

    /**
     * 更新信息
     * @returns 
     */
    public static create(): StructUpdateInfo {
        const c = this.POOL.pop() || new StructUpdateInfo();
        c._destroyed = false;
        return c;
    }
}