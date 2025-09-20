import BaseNode = cc.Node;
import { Vec2 } from "../struct/Vec2";

/**显示节点 */
export class MyNode extends BaseNode {
    
    /**自增的节点id */
    private static nameId = 0;
    /**置灰 */
    protected _myNodeGray = false;

    public constructor() {
        super();
        this.anchorX = 0.5;
        this.anchorY = 0.5;
        this.name = 'my_game_node_' + MyNode.nameId++;
    }

    /**是否已销毁*/
    public get destroyed() {
        return !cc.isValid(this, true);
    }

    /**添加子对象到指定层级上 */
    public addChildAtOrder(node: MyNode | cc.Node, zorder: number): MyNode {
        if (this.destroyed) {
            console.error('parent destroyed before add.');
            return this;
        }
        if (!node) {
            return this;
        }
        if ((node as any).destroyed) {
            console.error('child destroyed before add.');
            return this;
        }

        node.zIndex = zorder;
        this.addChild(node);
        return this;
    }

    public get visible() {
        return this.active;
    }

    public set visible(v: boolean) {
        this.active = v;
    }

    /**
     * 设置坐标
     * @param x 
     * @param y 
     */
    public pos(x: number, y: number): MyNode {
        this.x = x;
        this.y = y;
        return this;
    }

    /**透明度 */
    public get alpha() {
        return this.opacity / 255;
    }

    /**透明度 */
    public set alpha(v: number) {
        this.opacity = v * 255;
    }

    /**
    * 把stage的全局坐标转换为本地坐标。
    * @param point				全局坐标点。
    * @param createNewPoint	（可选）是否创建一个新的Point对象作为返回值，默认为false，使用输入的point对象返回，减少对象创建开销。
    * @param globalNode		global节点，默认为Laya.stage
    * @return 转换后的坐标的点。
    */
    public globalToLocal(point: Vec2, createNewPoint = false, globalNode: cc.Node = null): Vec2 {
        if (createNewPoint) {
            point = Vec2.create().setTo(point);
        }
        return this.convertToNodeSpaceAR(point);
    }

    /**
     * 移除自己
     */
    public removeSelf(): void {
        this.removeFromParent(false);
    }

    /**2D旋转 */
    public set rotation2D(v: number) {
        this.angle = -v;
    }

    /**2D旋转 */
    public get rotation2D() {
        return -this.angle;
    }
}