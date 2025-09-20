import { Loader } from "../../io/Loader";
import { ApiUtils } from "../../utils/ApiUtils";


/**各种常见的材质类型 */
const enum E_MaterialType {
    /**精灵 */
    Sprite,
    /**文字 */
    Label,
    /**骨骼 */
    Spine,
    /**矢量图 */
    Graphics,

    /**枚举数量 */
    Count
}


/**
 * 处理灰色
 */
export abstract class GrayUtils {

    /**常见的各种置灰与正常的材质载入完毕 */
    private static materalLoaded = false;
    /**常见的各种置灰与正常的材质 */
    private static materialList: cc.Material[] = [];
    /**灰度变化节点 */
    private static grayUpdateNodes: cc.Node[] = [];


    /**初始化灰度 */
    public static init(): void {
        const nodeList = this.grayUpdateNodes;
        const ccnode = cc.Node.prototype as any;

        ccnode.isGray = function (): boolean {
            if (this._gray === undefined) {
                this._gray = false;
            }
            if (this._grayUpdated === undefined) {
                this._grayUpdated = false;
            }
            return this._grayUpdated ? !this._gray : this._gray;
        };

        ccnode.setGray = function (gray: boolean): void {
            this._grayUpdated = true;
            this._gray = !gray;
            const idx = nodeList.indexOf(this);
            if (idx === -1) {
                nodeList.push(this);
            }
        };

        cc.js.getset(ccnode, 'gray', ccnode.isGray, ccnode.setGray, false, true);

        //
        if (this.materalLoaded) {
            return;
        }

        const ms = this.materialList;
        ms[E_MaterialType.Sprite * 2] = cc.Material.getBuiltinMaterial('2d-sprite');
        ms[E_MaterialType.Sprite * 2 + 1] = cc.Material.getBuiltinMaterial('2d-gray-sprite');
        ms[E_MaterialType.Label * 2] = cc.Material.getBuiltinMaterial('2d-label');
        ms[E_MaterialType.Spine * 2] = cc.Material.getBuiltinMaterial('2d-spine');
        ms[E_MaterialType.Graphics * 2] = cc.Material.getBuiltinMaterial('2d-graphics');

        let loading = 0;
        const addLoad = (idx: number, url: string) => {
            loading++;
            Loader.loadRes('materials/' + url, cc.Material, (err: any, material: cc.Material) => {
                if (material) {
                    ms[idx * 2 + 1] = material;
                }
                loading--;
                if (0 === loading) {
                    this.materalLoaded = true;
                }
            });
        };

        addLoad(E_MaterialType.Label, '2d-gray-label');
        addLoad(E_MaterialType.Spine, '2d-gray-spine');
        addLoad(E_MaterialType.Graphics, '2d-gray-graphics');
    }


    /**
     * 检查灰度更新
     * @returns 
     */
    public static update(): void {
        if (!this.materalLoaded) {
            return;
        }

        const nodeList = this.grayUpdateNodes;

        for (let i = nodeList.length - 1; i >= 0; i--) {
            const gnode = nodeList[i];
            if (ApiUtils.isDestroyed(gnode)) {
                nodeList.splice(i, 1);
                continue;
            }

            if (!(gnode as any)._grayUpdated) {
                nodeList.splice(i, 1);
                continue;
            }

            if (!gnode.activeInHierarchy) {
                continue;
            }

            let skip = false;
            let parent = gnode.parent;

            while (parent && !(parent instanceof cc.Scene)) {
                if (!parent.activeInHierarchy
                    || (parent as any)._grayUpdated) {
                    skip = true;            //当前不显示，或者父系有节点的灰度设置变化过(这时候父系节点自然会递归更新自己的子节点)
                    break;
                }
                parent = parent.parent;
            }

            if (skip) {
                continue;
            }

            nodeList.splice(i, 1);
            this.updateGray(gnode, gnode.parent.gray);
        }
    }


    /**
     * 更新灰度
     * @param node 
     * @param gray 
     * @returns 
     */
    private static updateGray(node: cc.Node, gray: boolean): void {
        if (!node.active) {
            return;
        }

        const nany = node as any;
        if (nany._grayUpdated) {
            nany._gray = !nany._gray;
        }
        nany._grayUpdated = false;

        if (!gray) {
            gray = nany._gray ? true : false;
        }

        //更改自身
        if (gray !== nany._showedGray) {
            nany._showedGray = gray;
            this.updateNodeGray(node, gray);
        }

        //更改子类
        const children = node.children;
        for (let i = 0, len = children.length; i < len; i++) {
            this.updateGray(children[i], gray);
        }
    }


    /**
     * 更新具体节点的灰色
     * @param node 
     * @param gray 
     */
    private static updateNodeGray(node: cc.Node, gray: boolean): void {
        const sprite = node.getComponent(cc.Sprite);
        if (sprite) {
            let update = true;
            if (node.parent) {
                const btn = node.parent.getComponent(cc.Button);
                if (btn && btn.target === node && btn.transition === cc.Button.Transition.SPRITE) {
                    update = false;
                }
            }
            if (update) {
                const idx = E_MaterialType.Sprite;
                const material = this.materialList[idx * 2 + (gray ? 1 : 0)];
                sprite.setMaterial(0, material);
            }
        }

        const label = node.getComponent(cc.Label);
        if (label) {
            const idx = E_MaterialType.Label;
            const material = this.materialList[idx * 2 + (gray ? 1 : 0)];
            label.setMaterial(0, material);
        }

        const spine = node.getComponent(sp.Skeleton);
        if (spine) {
            const idx = E_MaterialType.Spine;
            const material = this.materialList[idx * 2 + (gray ? 1 : 0)];
            spine.setMaterial(0, material);
        }

        const graphics = node.getComponent(cc.Graphics);
        if (graphics) {
            const idx = E_MaterialType.Graphics;
            const material = this.materialList[idx * 2 + (gray ? 1 : 0)];
            graphics.setMaterial(0, material);
        }

        const btn = node.getComponent(cc.Button);
        if (btn && btn.transition === cc.Button.Transition.SPRITE) {
            btn.interactable = !gray;
        }
    }
}