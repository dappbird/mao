import { DestroyedObj } from "./DestroyedObj";
import { BinarySearch } from "../math/BinarySearch";


/**
 * 哈希表
 */
export class HashMap<K, V> extends DestroyedObj {
    /**所有键 */
    protected keys: K[] = [];
    /**所有值 */
    protected values: V[] = [];
    /**自定义比对函数 */
    protected cmpFunc: (k1: K, k2: K) => number = null;


    /**释放 */
    public destroy(): boolean {
        if (this._destroyed) {
            return false;
        }
        this.clear();
        this.keys = null;
        this.values = null;
        this.cmpFunc = null;
        return super.destroy();
    }

    /**元素数量 */
    public size(): number {
        return this.keys.length;
    }

    /**
     * 设置比对函数
     * @param cmpFunc 
     */
    public setCmpFunc(cmpFunc: (k1: K, k2: K) => number): void {
        this.cmpFunc = cmpFunc;
    }

    /**
     * 添加元素
     * @param k 
     * @param v 
     * @returns 被替换的元素
     */
    public put(k: K, v: V, removeZero = true): V | null {
        if (k === undefined || k === null) {
            return null;
        }

        //数值类，不保存0
        if (removeZero && (v as any) === 0) {
            return this.remove(k) || (0 as any);
        }

        const idx = BinarySearch.getInsertIndex(this.keys, k, undefined, undefined, this.cmpFunc);
        if (idx >= this.keys.length) {
            this.keys.push(k);
            this.values.push(v);
            return null;
        }

        let insert = true;
        if (this.keys[idx] === k) {
            insert = false;
        }
        else if (this.cmpFunc) {
            insert = 0 !== this.cmpFunc(k, this.keys[idx]);
        }

        if (insert) {
            this.keys.splice(idx, 0, k);
            this.values.splice(idx, 0, v);
            return null;
        }
        else {
            const oldv = this.values[idx];
            this.values[idx] = v;
            return oldv;
        }
    }

    /**移除指定键值 */
    public remove(k: K): V | null {
        if (k === undefined || k === null) {
            return null;
        }
        const idx = BinarySearch.getIndex(this.keys, k, undefined, undefined, this.cmpFunc);
        if (idx >= 0) {
            const v = this.values[idx];
            this.keys.splice(idx, 1);
            this.values.splice(idx, 1);
            return v;
        }
        else {
            return null;
        }
    }

    /**
     * 清空
     * @param destroyValue 
     * @param destroyKey 
     */
    public clear(destroyValue?: (v: V) => void, destroyKey?: (k: K) => void): void {
        if (destroyValue) {
            const vs = this.values;
            for (let i = vs.length; i >= 0; i--) {
                destroyValue(vs[i]);
            }
        }
        if (destroyKey) {
            const ks = this.keys;
            for (let i = ks.length; i >= 0; i--) {
                destroyKey(ks[i]);
            }
        }
        this.keys.length = 0;
        this.values.length = 0;
    }

    /**获取指定值 */
    public get(k: K): V | null {
        if (k !== undefined && k !== null) {
            const idx = BinarySearch.getIndex(this.keys, k, undefined, undefined, this.cmpFunc);
            if (idx >= 0) {
                return this.values[idx];
            }
        }
        return null;
    }

    /**获取KEY的集合 */
    public getKeys(): K[] {
        return this.keys;
    }

    /**获取VALUE的集合 */
    public getValues(): V[] {
        return this.values;
    }

    /**
     * 设置键值数组
     * @param ks 
     * @param vs 
     */
    public setKeyAndValueList(ks: K[], vs: V[]): void {
        if (!ks || !vs || ks.length !== vs.length) {
            console.error('hash mao set key value error.', ks, vs);
            return;
        }
        const ck = this.keys;
        const cv = this.values;

        for (let i = ks.length - 1; i >= 0; i--) {
            ck[i] = ks[i];
            cv[i] = vs[i];
        }

        ck.length = cv.length = ks.length;
    }

    
    /**
     * 比对(默认K只能是number | string)
     * @param other 
     * @param add 
     * @param del 
     * @param update 
     * @param vcmp 
     */
     public cmps(
        other: HashMap<K, V>,
        add?: (k: K, v: V) => void,
        del?: (k: K, v: V) => void,
        update?: (k: K, v: any) => void,
        vcmp?: (curv: V, otherV: V) => any
    ): void {

        //参数不合法
        if (!other) {
            return;
        }

        const ks1 = this.keys;
        const ks2 = other.keys;

        //没有内容
        if (ks1.length === 0 && ks2.length === 0) {
            return;
        }

        const vs1 = this.values;
        const vs2 = other.values;

        if (!vcmp) {
            const type = typeof (vs1[0] || vs2[0]);
            switch (type) {
                case 'number':
                case 'string':
                    vcmp = HashMap.defaultCmp;
                    break;

                default:
                    console.error('unknown hashmao cmp func with type = ' + type + '.');
                    return;
            }
        }

        //删除
        if (del) {
            for (let i = 0, len = ks2.length; i < len; i++) {
                const k = ks2[i];
                const idx = BinarySearch.getIndex(ks1, k);
                if (idx === -1) {
                    del(k, vs2[i]);
                }
            }
        }

        //增改
        for (let i = 0, len = ks1.length; i < len; i++) {
            const k = ks1[i];
            const idx = BinarySearch.getIndex(ks2, k);
            if (idx === -1) {
                if (add) {
                    add(k, vs1[i]);
                }
            }
            else {
                if (update) {
                    const updatev = vcmp(vs1[i], vs2[idx]);
                    if (updatev || 0 === updatev) {
                        update(k, updatev);
                    }
                }
            }
        }
    }


    /**
     * 默认比对函数
     * @param v1 
     * @param v2 
     * @returns 
     */
    private static defaultCmp(v1: any, v2: any): any {
        return v1 === v2 ? false : v1;
    }
}