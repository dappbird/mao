import { BinarySearch } from "../math/BinarySearch";
import { MathUtils } from "../math/MathUtils";
import { ITimer } from "../timer/ITimer";
import { Handler } from "../utils/handler/Handler";
import { Pool } from "../utils/Pool";


/**
 * 带优先执行顺序的函数集合（执行顺序类似node zindex 越小越先）
 */
export class DPFunc {
    /**父节点 */
    private parent: DPFunc = null;
    /**自身调用(删除时只置空，需要判定是否存在) */
    private handles: Handler[] = null;
    /**子节点(删除时只置空，需要判定是否存在) */
    private children: DPFunc[] = null;
    /**优先级(删除时只置空，需要判定是否存在) */
    private propritys: number[] = null;
    /**检测空节点 */
    private needCheckEmpty: boolean = false;


    /**构造函数 */
    private constructor() {
        this.reuse();
    }


    /**重新启用 */
    private reuse(): this {
        this.handles = [];
        this.children = [];
        this.propritys = [];
        this.needCheckEmpty = false;
        return this;
    }


    /**释放 */
    public destroy(destroyChild = true): void {
        if (this.parent) {
            this.parent.removeChild(this, false);
            this.parent = null;
        }

        if (this.handles) {
            for (let i = this.handles.length - 1; i >= 0; i--) {
                this.handles[i].recover();
            }
            this.handles = null;
        }

        if (this.children) {
            if (destroyChild) {
                for (let i = this.children.length - 1; i >= 0; i--) {
                    this.children[i].destroy();
                }
            }
            this.children = null;
            this.propritys = null;
        }

        //回收
        Pool.recoverByClass(this);
    }


    /**设置需要检测空 */
    private setNeedCheckEmpty(): void {
        if (this.needCheckEmpty) {
            return;
        }
        if (this.handles && this.handles.length > 0) {
            return;
        }
        if (this.children && this.children.length > 0) {
            return;
        }

        let cur: DPFunc = this;

        while (cur) {
            cur.needCheckEmpty = true;
            cur = cur.parent;
        }

        if (!cur.parent) {
            ITimer.callLater(this, this.removeEmpty);
        }
    }


    /**移除 */
    public removeEmpty(): void {
        let cur: DPFunc = this;
        while (cur.parent) {
            cur = cur.parent;
        }
        cur.doRemoveEmpty();
    }


    /**移除 */
    private doRemoveEmpty(): void {
        const handles = this.handles;
        const children = this.children;

        this.needCheckEmpty = false;

        //子节点
        if (children) {
            for (let i = children.length - 1; i >= 0; i--) {
                const child = children[i];
                if (child && child.needCheckEmpty) {
                    child.doRemoveEmpty();
                }
            }
            MathUtils.removeEmptyItem(children);
            MathUtils.removeEmptyItem(this.propritys);
        }

        //回调器
        if (handles) {
            MathUtils.removeEmptyItem(handles);
        }

        //无子节点且无回调，释放
        if ((!children || children.length === 0) && (!handles || handles.length === 0)) {
            this.destroy();
        }
    }


    /**
     * 添加函数
     * @param method 函数
     * @param caller 调用者
     * @param args 参数
     * @param unique 去重，相同的method和caller只同时存在一个
     */
    public addMethod(method: Function, caller?: any, args?: any, unique = true): void {
        if (!method) {
            return;
        }
        const handle = Handler.create(caller, method, args, false);
        if (!this.handles) {
            this.handles = [];
        }

        //重复性判定
        if (unique) {
            const handles = this.handles;
            for (let i = handles.length - 1; i >= 0; i--) {
                const handle = handles[i];
                if (handle
                    && method === handle.method
                    && (!caller || caller === handle.caller)) {
                    return;
                }
            }
        }

        this.handles.push(handle);
    }


    /**
     * 移除函数
     * @param method 指定函数
     * @param caller 指定调用者
     * @param recursion 递归移除
     */
    public removeMethod(method?: Function, caller?: any, recursion = false): void {

        //删除自身
        const handles = this.handles;
        if (handles) {
            for (let i = handles.length - 1; i >= 0; i--) {
                const handle = handles[i];
                if (handle
                    && (!caller || caller === handle.caller)
                    && (!method || method === handle.method)) {
                    handle.recover();
                    handles[i] = undefined;
                }
            }
        }

        //递归移除
        if (recursion) {
            const children = this.children;
            if (children) {
                for (let i = children.length - 1; i >= 0; i--) {
                    const child = children[i];
                    if (child) {
                        child.removeMethod(method, caller);
                    }
                }
            }
        }

        //检测空
        this.setNeedCheckEmpty();
    }


    /**
     * 获取子节点
     * @param priority 
     */
    public getChild(priority: number, createWhenNoExist = false): DPFunc | undefined {
        const children = this.children;
        if (children) {
            const idx = BinarySearch.getIndex(this.propritys, priority);
            if (idx >= 0) {
                return children[idx];
            }
        }
        if (createWhenNoExist) {
            const dpf = DPFunc.create();
            this.addChild(dpf, priority);
            return dpf;
        }
    }


    /**
     * 添加子节点
     * @param child 
     * @param proprity 
     */
    public addChild(child: DPFunc, proprity = 1): void {
        if (this.children) {
            const idx = BinarySearch.getInsertIndex(this.propritys, proprity);
            if (idx === this.propritys.length) {
                this.propritys.push(proprity);
                this.children.push(child);
            }
            else {
                this.propritys.splice(idx, 0, proprity);
                this.children.splice(idx, 0, child);
            }
        }
        else {
            this.propritys = [];
            this.children = [];
            this.propritys.push(proprity);
            this.children.push(child);
        }
    }


    /**
     * 移除指定优先级的节点
     * @param priority 
     */
    public removeChildByPriority(priority: number, destroy = true): DPFunc {
        const child = this.getChild(priority);
        if (child) {
            this.removeChild(child, destroy, false);
        }
        return child;
    }


    /**
     * 移除子节点
     * @param target 
     * @param destroy 释放子节点
     * @param recursion 递归查找子节点
     */
    public removeChild(target: DPFunc, destroy = true, recursion = false): void {
        if (!target) {
            return;
        }
        const children = this.children;
        if (!children) {
            return;
        }

        //移除当前
        const idx = children.indexOf(target);
        if (idx >= 0) {
            children[idx] = undefined;
            this.propritys[idx] = NaN;
            this.setNeedCheckEmpty();
        }

        //递归移除子节点
        if (recursion) {
            for (let i = children.length - 1; i >= 0; i--) {
                const child = children[i];
                if (child) {
                    child.removeChild(target, false, true);
                }
            }
        }

        //释放节点
        if (destroy) {
            target.destroy();
        }
    }


    /**执行所有 */
    public run(): void {
        const children = this.children;
        const propritys = this.propritys;

        //低级->先执行
        if (children) {
            for (let i = 0; i < children.length; i++) {
                const child = children[i];
                if (child) {
                    if (propritys[i] < 0) {
                        child.run();
                    }
                    else {
                        break;
                    }
                }
            }
        }

        //自身回调
        const handles = this.handles;
        if (handles) {
            for (let i = 0; i < handles.length; i++) {
                const handle = handles[i];
                if (handle) {
                    handle.run();
                }
            }
        }

        //高级->后执行
        if (children) {
            for (let i = 0; i < children.length; i++) {
                const child = children[i];
                if (child && propritys[i] >= 0) {
                    child.run();
                }
            }
        }
    }



    /**获取权重函数 */
    public static create(): DPFunc {
        const v = Pool.createByClass(DPFunc) as DPFunc;
        v.reuse();
        return v;
    }
}