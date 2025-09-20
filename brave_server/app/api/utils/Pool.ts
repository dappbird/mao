/**对象池*/
export abstract class Pool {
    /**对象池标记 */
    public static readonly POOL_SIGN = '__IN_POOL_SIGN__';
    /**类的ID */
    private static _CLASS_ID_ = 1;
    /**标记的ID */
    private static _SIGN_ID_ = 1;
    /* 对象存放池。*/
    private static _poolDic: any = {};


    /**缓存池分配标志ID */
    public static getSignId(): number {
        return this._SIGN_ID_++;
    }


    /**
     * 根据对象类型标识字符，获取对象池。
     * @param sign 对象类型标识字符。
     * @return 对象池。
     */
    public static getPoolBySign(sign: string): any[] {
        return this._poolDic[sign] || (this._poolDic[sign] = []);
    }


    /**
     * 清除对象池的对象。
     * @param sign 对象类型标识字符。
     */
    public static clearBySign(sign: string): void {
        const list = this._poolDic[sign];
        if (list) {
            list.length = 0;
        }
    }


    /**
     * 将对象放到对应类型标识的对象池中。
     * @param sign 对象类型标识字符。
     * @param item 对象。
     */
    public static recover(sign: string, item: any): boolean {
        if (!item || item[this.POOL_SIGN]) {
            return false;
        }
        item[this.POOL_SIGN] = true;
        this.getPoolBySign(sign).push(item);
        return true;
    }


    /**
     * 根据类名进行回收，如果类有类名才进行回收，没有则不回收
     * @param	instance 类的具体实例
     */
    public static recoverByClass(instance: any): boolean {
        if (instance) {
            const className: string = instance['__className'] || instance.constructor._$gid;
            if (className) {
                return this.recover(className, instance);
            }
        }
        return false;
    }


    /**返回类的唯一标识*/
    private static getClassSign(cls: new () => any): string {
        let className: string = cls['__className'] || cls['_$gid'];
        if (!className) {
            className = cls['_$gid'] = '~~~pool_class_id_' + this._CLASS_ID_++;
        }
        return className;
    }


    /**
     * 根据类创建
     * @param cls 
     */
    public static createByClass<T>(cls: any): T {
        const sign = this.getClassSign(cls);
        return this.getItemByClass(sign, cls);
    }


    /**
     * <p>根据传入的对象类型标识字符，获取对象池中此类型标识的一个对象实例。</p>
     * <p>当对象池中无此类型标识的对象时，则根据传入的类型，创建一个新的对象返回。</p>
     * @param sign 对象类型标识字符。
     * @param cls 用于创建该类型对象的类。
     * @return 此类型标识的一个对象。
     */
    public static getItemByClass(sign: string, cls: any): any {
        if (!this._poolDic[sign]) {
            return new cls();
        }
        const pool = this.getPoolBySign(sign);
        if (pool.length === 0) {
            return new cls();
        }
        const rst = pool.pop();
        rst[this.POOL_SIGN] = false;
        return rst;
    }


    /**
     * <p>根据传入的对象类型标识字符，获取对象池中此类型标识的一个对象实例。</p>
     * <p>当对象池中无此类型标识的对象时，则使用传入的创建此类型对象的函数，新建一个对象返回。</p>
     * @param sign 对象类型标识字符。
     * @param createFun 用于创建该类型对象的方法。
     * @param caller this对象
     * @return 此类型标识的一个对象。
     */
    public static getItemByCreateFun(sign: string, createFun: Function, caller?: any): any {
        const pool = this.getPoolBySign(sign);
        if (pool.length === 0) {
            return createFun.call(caller);
        }
        const rst = pool.pop();
        rst[this.POOL_SIGN] = false;
        return rst;
    }

    /**
     * 根据传入的对象类型标识字符，获取对象池中已存储的此类型的一个对象，如果对象池中无此类型的对象，则返回 undefined 。
     * @param sign 对象类型标识字符。
     * @return 对象池中此类型的一个对象，如果对象池中无此类型的对象，则返回 undefined 。
     */
    public static getItem(sign: string): any {
        const pool = this.getPoolBySign(sign);
        if (pool.length === 0) {
            return;
        }
        const rst = pool.pop();
        rst[this.POOL_SIGN] = false;
        return rst;
    }
}