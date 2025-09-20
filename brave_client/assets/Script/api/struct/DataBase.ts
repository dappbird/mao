import { DestroyedObj } from "./DestroyedObj";
import { DPNum } from "./depth_priority/DPNum";



/**
 * 数据基类
 */
export abstract class DataBase extends DestroyedObj {

    /**属性 */
    public attrs: number[] = null;
    /**复杂数值 */
    public dpNums: DPNum[] = null;


    /**构造函数 */
    protected constructor(
        attrCount: number,
        dpNumCount: number
    ) {

        super();

        const myAttrs = this.attrs = [];
        const dps = this.dpNums = [];

        for (let i = 0; i < attrCount; i++) {
            myAttrs[i] = 0;
        }

        for (let i = 0; i < dpNumCount; i++) {
            dps[i] = DPNum.create();
        }
    }


    /**
     * 释放
     * @returns 
     */
    public destroy(): boolean {
        if (this._destroyed) {
            return false;
        }

        if (this.dpNums) {
            const dpList = this.dpNums;
            for (let i = 0, len = dpList.length; i < len; i++) {
                dpList[i].destroy();
            }
            this.dpNums = null;
        }

        this.attrs = null;

        return super.destroy();
    }


    /**
     * 获取计算值
     * @param idx 
     * @param depth 
     * @returns 
     */
    public getDPv(
        idx: number,
        depth?: number
    ): number {

        if (this.dpNums
            && idx >= 0
            && idx < this.dpNums.length) {
            return this.dpNums[idx].getV(depth);
        }

        return 0;
    }


    /**
     * 获取属性值
     * @param idx 
     * @returns 
     */
    public getv(
        idx: number
    ): number {

        if (this.attrs
            && idx >= 0
            && idx < this.attrs.length) {
            return this.attrs[idx];
        }

        return 0;
    }


    /**
     * 更新属性值
     * @param idx 
     * @param addv 
     * @returns 
     */
    public updatev(
        idx: number,
        addv: number
    ): number {

        if (this.attrs
            && idx >= 0
            && idx < this.attrs.length) {

            const oldv = this.attrs[idx];
            this.attrs[idx] = oldv + addv;
            
            return oldv;
        }
        
        return 0;
    }
}