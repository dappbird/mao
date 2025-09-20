
/**
 * 二分查找
 */
 export abstract class BinarySearch {

    /**查找插入位置的时候是否找到了相等的 */
    public static findEqualWhenInsert = false;

    /**
     * 二分查找指定值的插入索引
     * @param list 
     * @param target 函数时，返回 <0-小于，0-等于，>0-大于
     * @param left 
     * @param right 
     */
    public static getInsertIndex(list: any[], target?: any, left = 0, right = list.length - 1, cmpFunc?: (i1: any, i2: any) => number): number {
        if (target === undefined || target === null) {
            return right + 1;
        }

        const targetType = typeof (target);
        this.findEqualWhenInsert = true;

        if (cmpFunc) {
            while (left <= right) {
                const mid = (left + right) >> 1;
                const cmp = cmpFunc(target, list[mid]);
                if (cmp < 0) {
                    right = mid - 1;
                }
                else if (cmp > 0) {
                    left = mid + 1;
                }
                else {
                    return mid;
                }
            }
        }
        else if (targetType === 'number') {
            while (left <= right) {
                const mid = (left + right) >> 1;
                const data = list[mid];

                if (target < data) {
                    right = mid - 1;
                }
                else if (target > data) {
                    left = mid + 1;
                }
                else {
                    return mid;
                }
            }
        }
        else if (targetType === 'function') {
            const funcV = target as Function;
            while (left <= right) {
                const mid = (left + right) >> 1;
                const data = list[mid];
                const v = funcV(data);
                if (v < 0) {
                    right = mid - 1;
                }
                else if (v > 0) {
                    left = mid + 1;
                }
                else {
                    return mid;
                }
            }
        }
        else if (targetType === 'string') {
            const strv = target as string;
            while (left <= right) {
                const mid = (left + right) >> 1;
                const data = list[mid];
                const len = strv.length - data.length;
                if (len < 0) {
                    right = mid - 1;
                }
                else if (len > 0) {
                    left = mid + 1;
                }
                else {
                    if (target < data) {
                        right = mid - 1;
                    }
                    else if (target > data) {
                        left = mid + 1;
                    }
                    else {
                        return mid;
                    }
                }
            }
        }
        else {
            //默认转成字符串查找
            const strv = target.toString();
            while (left <= right) {
                const mid = (left + right) >> 1;
                const data = list[mid].toString();
                const len = strv.length - data.length;
                if (len < 0) {
                    right = mid - 1;
                }
                else if (len > 0) {
                    left = mid + 1;
                }
                else {
                    if (strv < data) {
                        right = mid - 1;
                    }
                    else if (strv > data) {
                        left = mid + 1;
                    }
                    else {
                        return mid;
                    }
                }
            }
        }

        this.findEqualWhenInsert = false;

        return right + 1;
    }

    /**
     * 二分查找指定值位置
     * @param list 
     * @param target 
     * @param left 
     * @param right 
     * @param cmpFunc 
     * @returns 
     */
    public static getIndex(list: any[], target: any, left?: number, right?: number, cmpFunc?: (i1: any, i2: any) => number): number {
        const idx = this.getInsertIndex(list, target, left, right, cmpFunc);
        return this.findEqualWhenInsert ? idx : -1;
    }

    /**
     * 不存在则插入(数组必须事先有序)
     * @param list 
     * @param target 
     * @param left 
     * @param right 
     * @param cmpFunc 
     */
    public static insertWhenNoExist(list: any[], target: any, left?: number, right?: number, cmpFunc?: (i1: any, i2: any) => number): void {
        const idx = this.getInsertIndex(list, target, left, right, cmpFunc);
        if (!this.findEqualWhenInsert) {
            if (idx >= list.length) {
                list.push(target);
            }
            else {
                list.splice(idx, 0, target);
            }
        }
    }
}