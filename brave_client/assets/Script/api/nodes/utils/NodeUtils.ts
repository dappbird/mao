import { E_AsyncEvent } from "../../../game/E_AsyncEvent";
import { Api } from "../../Api";
import { IAsync } from "../../event/IAsync";
import { Vec2 } from "../../struct/Vec2";
import { LabelCharCacheBatch } from "../label/LabelCharCacheBatch";
import { LabelUtils } from "../label/LabelUtils";
import { Wnd } from "../wnd/Wnd";
import { WndMgr } from "../wnd/WndMgr";
import { GrayUtils } from "./GrayUtils";
import { LayoutCtrl } from "./LayoutCtl";
import { PrefabRefCtrl } from "./PrefabRefCtrl";
import { TouchEventCtrl } from "./TouchEventCtrl";



/**节点通用工具 */
export abstract class NodeUtils {

    /**
     * 初始化
     */
    public static init(): void {
        GrayUtils.init();
        PrefabRefCtrl.init();
        TouchEventCtrl.init();
        LayoutCtrl.init();
        LabelUtils.init();
        LabelCharCacheBatch.init();
        this.recursionDestroy();
    }


    /**
     * 递归释放
     */
    private static recursionDestroy(): void {
        //cc.node
        {
            const systemDestroy = cc.Node.prototype.destroy;
            cc.Node.prototype.destroy = function () {
                (this as cc.Node).destroyAllChildren();
                const r = systemDestroy.call(this);
                Api.offAll(this);
                return r;
            };
        }

        //cc.Component
        {
            const systemDestroy = cc.Component.prototype.destroy;
            cc.Component.prototype.destroy = function () {
                const r = systemDestroy.call(this);
                Api.offAll(this);
                return r;
            };
        }
    }


    /**
     * 更新
     */
    public static update(): void {
        GrayUtils.update();
        LabelCharCacheBatch.resetBatchLabel();
        PrefabRefCtrl.updateRefCount();
    }


    /**
     * 添加默认的自适应组件
     * @param node 
     * @returns 
     */
    public static addDefaultWidget(node: cc.Node): cc.Widget {
        const widget = node.getComponent(cc.Widget) || node.addComponent(cc.Widget);
        widget.alignMode = cc.Widget.AlignMode.ON_WINDOW_RESIZE;
        widget.isAlignLeft = true;
        widget.isAlignRight = true;
        widget.isAlignTop = true;
        widget.isAlignBottom = true;
        widget.left = widget.right = widget.top = widget.bottom = 0;
        widget.updateAlignment();
        return widget;
    }


    /**
     * 更新所属分组
     * @param node 
     * @param group 
     */
    public static updateGroup(node: cc.Node, group: string): void {
        node.group = group;
        const children = node.children;
        for (let i = 0, len = children.length; i < len; i++) {
            this.updateGroup(children[i], group);
        }
    }


    /**默认处理回调函数 */
    private static instantiateProcessCallbackList: Function[] = [];


    /**
     * 添加预处理
     * @param cb 
     */
    public static addInstantiateProcessCallback(cb: Function): void {
        this.instantiateProcessCallbackList.push(cb);
    }


    /**
     * 新建节点
     * @param prefab 
     * @returns 
     */
    public static instantiate(prefab: cc.Prefab | cc.Node): cc.Node {
        const n: cc.Node = cc.instantiate(prefab) as cc.Node;
        if (n) {
            n.active = true;
            //预处理
            const list = this.instantiateProcessCallbackList;
            for (let i = 0, len = list.length; i < len; i++) {
                list[i](n);
            }
        }
        return n;
    }


    /**
     * 预处理
     * @param node 
     */
    public static prefabPreProcess(node: cc.Node): void {
        LabelUtils.updateCacheMode(node);
    }


    /**
     * 递归查找
     * @param root 根节点
     * @param name 名称
     * @returns 
     */
    public static getChildByName(root: cc.Node, name: string): cc.Node {
        //已释放的不存在
        if (!root || !cc.isValid(root, true)) {
            return null;
        }

        let c = root.getChildByName(name);
        if (c) {
            return c;
        }

        const cs = root.children;
        for (let i = 0, len = cs.length; i < len; i++) {
            c = this.getChildByName(cs[i], name);
            if (c) {
                return c;
            }
        }

        return null;
    }

    /**区域外点击关闭的窗体 */
    private static touchNodesOutsideWnds: Wnd[] = [];

    /**
     * 点击节点外回调
     * @param nodes node必须有大小，即width height要有值
     * @param caller 
     * @param cb 
     */
    public static touchNodesOutside(nodes: cc.Node[], caller: any, cb?: () => void): void {
        const isWnd = caller instanceof Wnd;
        if (!cb && !isWnd) {
            return;
        }
        if (!nodes || nodes.length <= 0) {
            return;
        }

        const wndList = this.touchNodesOutsideWnds;
        const closeWnd = !cb && isWnd;
        if (isWnd) {
            wndList.push(caller);
        }

        IAsync.on(IAsync.getEventId(E_AsyncEvent.MouseDown), nodes[0], (pos: Vec2) => {
            //去除已关闭窗体
            for (let i = wndList.length - 1; i >= 0; i--) {
                if (wndList[i].destroyed) {
                    wndList.splice(i, 1);
                }
            }

            //已关闭
            if (closeWnd && (caller as Wnd).destroyed) {
                return true;
            }

            if (isWnd) {
                let selWnd: Wnd = null;
                WndMgr.forearchWindows((wnd: Wnd) => {
                    if (wndList.indexOf(wnd) >= 0) {
                        selWnd = wnd;
                        return true;
                    }
                    return false;
                });
                if (selWnd !== caller) {
                    return; //取第一个计算，非第一个跳过
                }
            }

            const v2 = Vec2.create();
            let outside = true;

            for (let i = nodes.length - 1; i >= 0; i--) {
                const node = nodes[i];
                if (!node.activeInHierarchy) {
                    continue;
                }

                node.convertToNodeSpaceAR(pos, v2);

                if (v2.x >= -node.anchorX * node.width
                    && v2.y >= -node.anchorY * node.height
                    && v2.x <= (1 - node.anchorX) * node.width
                    && v2.y <= (1 - node.anchorY) * node.height) {
                    outside = false;
                    break;
                }
            }

            if (outside) {
                if (closeWnd) {
                    (caller as Wnd).close();
                }
                else {
                    cb && cb.call(caller);
                }
            }
        });
    }


    /**
    * 广度优先搜索激活的组件
    * @param node 
    * @param type
    * @param list 
    * @returns 
    */
    public static getComponentBFS<T extends cc.Component>(
        node: cc.Node,
        type: { prototype: T },
        list?: T[]
    ): T[] {

        const isTop = list ? false : true;
        if (isTop) {
            list = [];
        }

        if (node.activeInHierarchy) {

            if (isTop) {
                const c = node.getComponent(type);
                if (c && c.enabled) {
                    list.push(c);
                }
            }

            const chs = node.children;

            if (chs) {
                for (let i = 0, len = chs.length; i < len; i++) {
                    if (chs[i].active) {
                        const c = node.getComponent(type);
                        if (c && c.enabled) {
                            list.push(c);
                        }
                    }
                }
                for (let i = 0, len = chs.length; i < len; i++) {
                    if (chs[i].active) {
                        this.getComponentBFS(chs[i], type, list);
                    }
                }
            }
        }

        return list;
    }


    /**
     * 更新以获取确切大小
     * @param node 
     */
    public static updateAlignment(node: cc.Node): void {
        const list = this.getComponentBFS(node, cc.Widget);
        for (let i = 0; i < list.length; i++) {
            list[i].updateAlignment();
        }
    }


    /**
     * 更新布局
     * @param node 
     */
    public static updateLayout(node: cc.Node): void {
        const list = this.getComponentBFS(node, cc.Layout);
        for (let i = list.length - 1; i >= 0; i--) {
            list[i].updateLayout();
        }
    }


    /**
     * 更新以获取确切大小  （保留，出bug可回退）
     * @param node 
     * @param skipOutScrollView 
     */
    private static updateAlignment2(node: cc.Node, skipOutScrollView = true): void {
        const widgetList: cc.Widget[] = [];
        let findOutScrollView = false;
        let cur = node;

        while (cur) {
            const widget = cur.getComponent(cc.Widget);
            if (!widget || !widget.enabled) {
                break;
            }

            if (skipOutScrollView && cur !== node) {
                const sv = cur.getComponent(cc.ScrollView);
                if (sv && sv.content) {
                    for (let i = widgetList.length - 1; i >= 0; i--) {
                        if (widgetList[i].node === sv.content) {
                            findOutScrollView = true;
                            widgetList.length = i;
                            break;
                        }
                    }
                }
            }

            //外层更新会导致回滚到第一个item
            if (findOutScrollView) {
                break;
            }

            widgetList.push(widget);
            cur = cur.parent;
            if (!cur.parent) {
                break;
            }
        }

        for (let i = widgetList.length - 1; i >= 0; i--) {
            widgetList[i].updateAlignment();
        }
    }
}