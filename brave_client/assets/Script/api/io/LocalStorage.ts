/**没有时间限制的数据存储*/
export class LocalStorage {
    /**@ 基础类*/
    public static _baseClass: any;
    /**数据列表*/
    public static items: any;
    /**是否支持*/
    public static support = false;

    /**初始化 */
    public static init(): boolean {
        if (!this._baseClass) {
            this._baseClass = Storage;
            Storage.init();
            this.items = this._baseClass.items;
            this.support = this._baseClass.support;
        }
        return this.support;
    }

    /**
     * 存储指定键名和键值，字符串类型。
     * @param key 键名。
     * @param value 键值。
     */
    public static setItem(key: string, value: string): void {
        this._baseClass.setItem(key, value);
    }

    /**
     * 获取指定键名的值。
     * @param key 键名。
     * @return 字符串型值。
     */
    public static getItem(key: string): string {
        return this._baseClass.getItem(key);
    }

    /**
     * 存储指定键名及其对应的 <code>Object</code> 类型值。
     * @param key 键名。
     * @param value 键值。是 <code>Object</code> 类型，此致会被转化为 JSON 字符串存储。
     */
    public static setJSON(key: string, value: any): void {
        this._baseClass.setJSON(key, value);
    }

    /**
     * 获取指定键名对应的 <code>Object</code> 类型值。
     * @param key 键名。
     * @return <code>Object</code> 类型值
     */
    public static getJSON(key: string): any {
        return this._baseClass.getJSON(key);
    }

    /**
     * 删除指定键名的信息。
     * @param key 键名。
     */
    public static removeItem(key: string): void {
        this._baseClass.removeItem(key);
    }

    /**
     * 清除本地存储信息。
     */
    public static clear(): void {
        this._baseClass.clear();
    }
}

/**系统存储缓冲接口 */
class Storage {

    /**数据列表*/
    public static items: any;
    /**是否支持*/
    public static support = false;

    public static init(): void {
        try {
            this.support = true;
            this.items = cc.sys.localStorage || window.localStorage;
            this.setItem('mygame', '1');
            this.removeItem('mygame');
        }
        catch (e) {
            this.support = false;
        }
        if (!this.support) {
            console.log('LocalStorage is not supprot or browser is private mode.');
        }
    }

    /**
     * 存储指定键名和键值，字符串类型。
     * @param key 键名。
     * @param value 键值。
     */
    public static setItem(key: string, value: string): void {
        this.support && this.items.setItem(key, value);
    }

    /**
     * 获取指定键名的值。
     * @param key 键名。
     * @return 字符串型值。
     */
    public static getItem(key: string): string {
        return this.support ? this.items.getItem(key) : undefined;
    }

    /**
     * 存储指定键名和它的 <code>Object</code> 类型值。
     * @param key 键名。
     * @param value 键值。是 <code>Object</code> 类型，此致会被转化为 JSON 字符串存储。
     */
    public static setJSON(key: string, value: any): void {
        try {
            this.support && this.items.setItem(key, JSON.stringify(value));
        }
        catch (e) {
            console.warn("set localStorage failed", e);
        }
    }

    /**
     * 获取指定键名的 <code>Object</code> 类型值。
     * @param key 键名。
     * @return <code>Object</code> 类型值
     */
    public static getJSON(key: string): any {
        try {
            const obj = JSON.parse(this.support ? this.items.getItem(key) : undefined);
            return obj;
        }
        catch (err) {
            return this.items.getItem(key);
        }
    }

    /**
     * 删除指定键名的信息。
     * @param key 键名。
     */
    public static removeItem(key: string): void {
        this.support && this.items.removeItem(key);
    }

    /**清除本地存储信息*/
    public static clear(): void {
        this.support && this.items.clear();
    }
}