
import { Loader } from "../../../Script/api/io/Loader";
import { E_ItemID } from "../../../Script/data/defs/item/E_ItemID";
import { PrefabUIWnd } from "../../../Script/wnds/com/PrefabUIWnd";
import { MathUtils } from "../../api/math/MathUtils";
import { Spine } from "../../api/nodes/Spine";
import { ITimer } from "../../api/timer/ITimer";
import { WndIconUtils } from "../utils/WndIconUtils";

/**金币手机 */
export default class WndGetItemAction extends PrefabUIWnd {

    //移动到顶部icon位置
    private movePosList: cc.Vec3[];
    //奖励ID列表
    private itemIDList: []


    /**
     * 初始化窗体
     */
    public init(movePosList, idList): void {
        this.setAutoMask(false);
        this.wndSwallowTouchEvent = false;
        this.loadUIPrefab('getItemAction/WndGetItemAction');
        this.movePosList = movePosList;
        this.itemIDList = idList;
    }

    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        for (let i = 0; i < this.itemIDList.length; ++i) {
            switch (this.itemIDList[i]) {
                case E_ItemID.Copper:
                    this.showGetItemAction(node, this.itemIDList[i], this.movePosList[0]);
                    break;
                case E_ItemID.Diamonds:
                    this.showGetItemAction(node, this.itemIDList[i], this.movePosList[1]);
                    break;
            }
        }

    }
    /**获得金币砖石特效
    *  @param parent 父节点
    * * @param itemID 道具ID
    */
    private showGetItemAction(parent: cc.Node, itemID: number, pos: cc.Vec3) {
        let num = 15;//生成个数
        let randomNumList = [-200, 400, 600, 200, -60, -300, -160, 150, 40, 100, -80]
        let createItem = (id, moveToPos) => {
            for (let i = 0; i < num; ++i) {
                let itemNode = parent.getChildByName('itemNode')
                let item: cc.Node = cc.instantiate(itemNode);
                let path = WndIconUtils.getItemIconUrl(id);
                Loader.loadDynamicSprite(item, path);
                item.scale = 0.7;
                item.active = true;
                let posOffsetX = MathUtils.random(-50, 50);
                let posOffsetY = MathUtils.random(-50, 50);
                item.x = posOffsetX;
                item.y = posOffsetY;
                parent.addChild(item);

                ITimer.once(i * 1, this, () => {
                    let randomX = MathUtils.random(0, randomNumList.length - 1);
                    let randomY = MathUtils.random(0, randomNumList.length - 1);
                    var bezier = [cc.v2(item.x, item.y), cc.v2(item.x + randomNumList[randomX], item.y + randomNumList[randomY]), cc.v2(moveToPos.x, moveToPos.y)];
                    var bezierTo = cc.bezierTo(0.2 + (i * 0.1), bezier).easing(cc.easeQuinticActionOut())
                    let cancelItem = cc.tween().call(() => {
                        if (i == 0 || i == 6 || i == 9) {
                            Spine.createAsync('jinbishouji/jinbishouji', (sp: Spine) => {
                                if (!sp) {
                                    return;
                                }
                                sp.name = 'sp';
                                sp.pos(moveToPos.x, moveToPos.y);
                                parent.addChild(sp);
                                sp.play('jinbishouji', false);
                                sp.onceAutoHold(() => {
                                }, 60, true)
                            }, parent)
                        }
                        if (i >= (num - 1)) {
                            this.close();
                        }
                        item.destroy();

                    })
                    cc.tween(item)
                        .then(bezierTo)
                        .then(cancelItem)
                        .start();

                })
            }
        }
        createItem(itemID, pos);
    }

    public getNode() {
        return this.prefabUINode;
    }
}