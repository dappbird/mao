import { StringUtils } from "../utils/StringUtils";
import { Random } from "./Random";

/**排序工具 */
export abstract class SortUtils {

    /**
     * 随机打乱
     * @param list 
     * @param r 
     */
    public static shuffle(list: any[], r?: Random) {
        const len = list.length;
        if (r) {
            for (let i = 0; i < len - 1; i++) {
                const midx = len - 1 - i;
                const index = r.random(0, midx);
                const temp = list[index];
                list[index] = list[midx];
                list[midx] = temp;
            }
        }
        else {
            for (let i = 0; i < len - 1; i++) {
                const index = (Math.random() * (len - i)) >> 0;
                const temp = list[index];
                list[index] = list[len - i - 1];
                list[len - i - 1] = temp;
            }
        }
    }

    /**是否选中标志 */
    private static getIndexsSelectedFlags = new Array<boolean>();

    /**
     * 根据权重获取索引数组
     * @param list 目标数组
     * @param size 需要的数量
     * @param getWeight 自定义权重获取
     * @param left 开始坐标
     * @param right 结束坐标（包含）
     */
    public static getIndexs(
        list: any[],
        size?: number,
        getWeight?: (item: any) => number,
        left = 0,
        right = list.length - 1
    ): number[] {
        //参数检查
        if (!list || list.length <= 0) {
            return [];
        }

        if (right > list.length - 1) {
            right = list.length - 1;
        }
        if (right <= 0) {
            return [];
        }

        if (left === right) {
            return [left];
        }
        else if (left > right) {
            const tmp = left;
            left = right;
            right = tmp;
        }

        size = size || (right - left + 1);

        //重置标志
        const sels = this.getIndexsSelectedFlags;
        for (let i = 0, n = right - left + 1; i < n; i++) {
            sels[i] = false;
        }

        //取值(直接冒泡了)
        const idxs = new Array<number>();
        for (let i = 0; i < size; i++) {
            let maxIdx = -1;
            for (let j = left; j <= right; j++) {
                if (sels[j - left]) {
                    continue;
                }
                if (maxIdx === -1) {
                    maxIdx = j;
                    continue;
                }

                if (getWeight) {
                    if (getWeight(list[maxIdx]) < getWeight(list[j])) {
                        maxIdx = j;
                    }
                }
                else {
                    if (list[maxIdx] < list[j]) {
                        maxIdx = j;
                    }
                }
            }
            if (maxIdx >= 0) {
                sels[maxIdx - left] = true;
                idxs.push(maxIdx);
            }
        }

        return idxs;
    }

    /**交换元素 */
    private static swapItem(list: any[], idx1: number, idx2: number): void {
        if (idx1 !== idx2) {
            const t = list[idx1];
            list[idx1] = list[idx2];
            list[idx2] = t;
        }
    }


    /**
     * 快速排序(从小到大)
     * @param list 
     * @param cmp return < 0:<, 0: ==, > 0: >
     * @param left 
     * @param right 
     */
    public static quickSort(
        list: any[],
        cmp?: (ele1: any, ele2: any, cmpParam?: any) => number,
        left?: number,
        right?: number,
        cmpParam?: any
    ): void {

        //参数检查
        if (!list || list.length <= 0) {
            return;
        }
        if (left === undefined || left === null || left < 0) {
            left = 0;
        }
        if (right === undefined || right === null || right >= list.length) {
            right = list.length - 1;
        }
        if (left === right) {
            return;
        }
        if (left > right) {
            const t = left;
            left = right;
            right = t;
        }

        //字符串自定义排序
        if (!cmp && typeof (list[left]) === 'string') {
            cmp = StringUtils.compare;  //默认的字符串比较函数
        }

        //实际排序开始
        if (cmp) {
            this.quickSortCustom(list, left, right, cmp, cmpParam);
        }
        else {
            this.quickSortSimple(list, left, right);
        }
    }


    /**
     * 快速中值获取
     * @param s 
     * @param l 
     * @param r 
     * @returns 
     */
    private static quickSortPartitionSimple(
        s: any[],
        l: number,
        r: number
    ): number {
        //三数中值分割
        const mid = (l + r) >> 1;
        if (s[l] > s[r]) {
            this.swapItem(s, l, r);
        }
        if (s[mid] > s[r]) {
            this.swapItem(s, mid, r);
        }
        if (s[mid] > s[l]) {
            this.swapItem(s, l, mid);
        }

        let i = l;
        let j = r;
        const x = s[l];

        while (i < j) {
            while (i < j && s[j] >= x) {
                j--;
            }
            if (i < j) {
                s[i++] = s[j];
            }
            while (i < j && s[i] <= x) {
                i++;
            }
            if (i < j) {
                s[j--] = s[i];
            }
        }
        s[i] = x;
        return i;
    }


    /**
     * 快速排序
     * @param s 
     * @param l 
     * @param r 
     */
    private static quickSortSimple(s: any[], l: number, r: number): void {
        const i = this.quickSortPartitionSimple(s, l, r);
        if (l < i - 1) {
            this.quickSortSimple(s, l, i - 1);
        }
        if (i + 1 < r) {
            this.quickSortSimple(s, i + 1, r);
        }
    }


    /**
     * 快速中值获取
     * @param s 
     * @param l 
     * @param r 
     * @param cmpFunc 
     * @param cmpParam 
     * @returns 
     */
    private static quickSortPartitionCustom(
        s: any[],
        l: number,
        r: number,
        cmpFunc: (ele1: any, ele2: any, cmpParam?: any) => number,
        cmpParam?: any
    ): number {

        //三数中值分割
        const mid = (l + r) >> 1;
        if (l !== r && cmpFunc(s[l], s[r], cmpParam) > 0) {
            this.swapItem(s, l, r);
        }
        if (mid !== r && cmpFunc(s[mid], s[r], cmpParam) > 0) {
            this.swapItem(s, mid, r);
        }
        if (mid !== r && cmpFunc(s[mid], s[l], cmpParam) > 0) {
            this.swapItem(s, mid, l);
        }

        let i = l;
        let j = r;
        const x = s[l];

        while (i < j) {
            while (i < j && cmpFunc(s[j], x, cmpParam) >= 0) {
                j--;
            }
            if (i < j) {
                s[i++] = s[j];
            }
            while (i < j && cmpFunc(s[i], x, cmpParam) <= 0) {
                i++;
            }
            if (i < j) {
                s[j--] = s[i];
            }
        }
        s[i] = x;
        return i;
    }


    /**
     * 快排自定义
     * @param s 
     * @param l 
     * @param r 
     * @param cmp 
     * @param cmpParam 
     */
    private static quickSortCustom(
        s: any[],
        l: number,
        r: number,
        cmp: (item1: any, item2: any, cmpParam?: any) => number,
        cmpParam?: any
    ): void {

        const i = this.quickSortPartitionCustom(s, l, r, cmp, cmpParam);

        if (l < i - 1) {
            this.quickSortCustom(s, l, i - 1, cmp, cmpParam);
        }
        if (i + 1 < r) {
            this.quickSortCustom(s, i + 1, r, cmp, cmpParam);
        }
    }
}