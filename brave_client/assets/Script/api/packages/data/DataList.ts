import { Api } from "../../Api";
import { EventEmitter } from "../../event/EventEmitter";
import { BinarySearch } from "../../math/BinarySearch";

/** 战斗数据-数值*/
export class DataList extends EventEmitter {
    /**删除了 */
    public destroyed = false;
    /**数值 */
    public dataList: number[];
    /**清空时要保留的索引 */
    protected clearDataSaveIndexList: number[];

    /**
    * 初始化数据
    * @param count 属性数量
    */
    public initData(count: number) {
        const oldList = this.dataList;
        if (oldList) {
            if (count > oldList.length) {
                const newData = DataList.getDataListFromPool(count);
                DataList.copyData(oldList, newData, 0, oldList.length - 1);
                DataList.resetToValue(newData, oldList.length, count - 1);
                this.dataList = newData;
            }
            else if (count < oldList.length) {
                //容量变小的直接使用，只是初始化未使用部分为0
                DataList.resetToValue(oldList, count, oldList.length - 1);
            }
        }
        else {
            this.dataList = DataList.getDataListFromPool(count);
            this.clearData();
        }
    }

    /**释放 */
    public destroy(): boolean {
        if (this.destroyed) {
            return false;
        }

        this.destroyed = true;
        Api.offAll(this);
        this.destroyEventEmitter();
        if (this.dataList) {
            DataList.putDataListToPool(this.dataList);
            this.dataList = undefined;
        }
        return true;
    }

    /**添加执行clear操作时要保留的数据 */
    public addClearDataSaveIndex(index: number): void {
        if (index >= 0 && index < this.dataList.length) {
            if (!this.clearDataSaveIndexList) {
                this.clearDataSaveIndexList = DataList.getDataListFromPool(0, true);
            }
            BinarySearch.insertWhenNoExist(this.clearDataSaveIndexList, index);
        }
    }

    /**添加执行clear操作时要保留的数据 */
    public removeClearDataSaveIndex(index: number): void {
        if (index >= 0
            && index < this.dataList.length
            && this.clearDataSaveIndexList) {
            const idx = BinarySearch.getIndex(this.clearDataSaveIndexList, index);
            if (idx >= 0) {
                this.clearDataSaveIndexList.splice(idx, 1);
            }
        }
    }

    /**清空所有值 */
    public clearData(): void {
        const ds = this.dataList;
        const saveList = this.clearDataSaveIndexList;
        let buff = DataList.saveBuff;

        if (saveList && saveList.length > 0) {
            if (!buff || buff.length < saveList.length) {
                if (buff) {
                    DataList.putDataListToPool(buff);
                }
                buff = DataList.saveBuff = DataList.getDataListFromPool(saveList.length);
            }
        }

        //存
        if (saveList) {
            DataList.copyData(ds, buff, 0, saveList.length - 1, saveList);
        }

        //清
        DataList.resetToValue(ds);

        //复原
        if (saveList) {
            DataList.copyData(buff, ds, 0, saveList.length - 1, undefined, saveList);
        }
    }

    /**设置值 */
    public getData(idx: number): number {
        return this.dataList[idx];
    }

    /**设置值 */
    public setData(idx: number, v: number): void {
        this.dataList[idx] = v;
    }

    /**获取数值列表 */
    public getDataList(): number[] {
        return this.dataList;
    }

    /**相等 */
    public equals(other: DataList): boolean {
        if (!other) {
            return false;
        }

        const l1 = this.dataList;
        const l2 = other.dataList;

        if ((l1 && !l2)
            || (!l2 && l1)
            || l1.length !== l2.length) {
            return false;
        }

        for (let i = l1.length - 1; i >= 0; i--) {
            if (l1[i] !== l2[i]) {
                return false;
            }
        }

        return true;
    }

    /**克隆数值 */
    public cloneData(other: DataList): void {
        if (!other) {
            console.error('clone data can not be null.');
            return;
        }
        if (!this.dataList || !other.dataList) {
            console.error('clone data with no data.');
            return;
        }

        //数据
        {
            const src = other.dataList;
            const dst = this.dataList
            if (dst.length !== src.length) {
                console.error('clone data with length ', dst.length, src.length);
                return;
            }

            for (let i = 0, len = src.length; i < len; i++) {
                dst[i] = src[i];
            }
        }

        //保存的
        if (other.clearDataSaveIndexList) {
            const src = other.clearDataSaveIndexList;
            let dst = this.clearDataSaveIndexList;
            const len = src.length;

            if (!dst || dst.length !== src.length) {
                dst = this.clearDataSaveIndexList = DataList.getDataListFromPool(len, true);
            }
            for (let i = 0; i < len; i++) {
                dst[i] = src[i];
            }
        }
        else {
            this.clearDataSaveIndexList = undefined;
        }
    }

    ////////////////////////////////////////////////////////////////////////////////

    /**清空时候数据缓存 */
    private static saveBuff: number[];
    /**数组缓存池，按长度由小到大 */
    private static POOL = new Array<number[]>();
    /**插入时的排序对象 */
    private static insertWhenNoExistList: number[];

    /**插入排序函数 */
    protected static insertWhenNoExist(ele: number[]): number {
        const list = DataList.insertWhenNoExistList;
        if (ele === list) {
            return 0;
        }
        if (list.length < ele.length) {
            return -1;
        }
        else {
            return 1;
        }
    }

    /**
     * 重置数据为指定值
     * @param list 
     * @param left 包含
     * @param right 包含
     * @param v 
     */
    public static resetToValue(list: any[], left = 0, right = list.length - 1, v = 0, idxs?: number[]): void {
        if (left > right || right < 0) {
            return;
        }
        if (left < 0) {
            left = 0;
        }
        if (right >= list.length) {
            right = list.length - 1;
        }
        if (idxs) {
            for (let i = left; i <= right; i++) {
                list[idxs[i]] = v;
            }
        }
        else {
            for (let i = left; i <= right; i++) {
                list[i] = v;
            }
        }
    }

    /**
     * 拷贝数据
     * @param src 
     * @param dst 
     * @param left 包含
     * @param right 包含
     */
    public static copyData(src: any[], dst: any[], left = 0, right = src.length - 1, srcIdxs?: number[], dstIdxs?: number[]): void {
        if (left > right) {
            return;
        }
        if (srcIdxs && dstIdxs) {
            for (let i = left; i <= right; i++) {
                dst[dstIdxs[i]] = src[srcIdxs[i]];
            }
        }
        else if (srcIdxs) {
            for (let i = left; i <= right; i++) {
                dst[i] = src[srcIdxs[i]];
            }
        }
        else if (dstIdxs) {
            for (let i = left; i <= right; i++) {
                dst[dstIdxs[i]] = src[i];
            }
        }
        else {
            for (let i = left; i <= right; i++) {
                dst[i] = src[i];
            }
        }
    }

    /**
    * 获取数组
    * @param size 数组长度
    * @param harsh 长度强一致（只保证长度一致，数据未初始化）
    */
    public static getDataListFromPool(size = 0, harsh = false): number[] {
        const list = this.POOL.pop() || (new Array<number>());
        list.length = size;
        return list;
    }

    /**缓存数组 */
    public static putDataListToPool(list: number[]): void {
        if (!list) {
            return;
        }
        const oldList = this.insertWhenNoExistList;
        this.insertWhenNoExistList = list;

        if (this.POOL.indexOf(list) === -1) {
            list.length = 0;
            this.POOL.push(list);
        }

        //   BinarySearch.insertWhenNoExist(this.POOL, this.insertWhenNoExist);
        this.insertWhenNoExistList = oldList;
    }
}