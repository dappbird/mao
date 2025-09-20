import { IAsync } from "../../../api/event/IAsync";
import { Loader } from "../../../api/io/Loader";
import { Button } from "../../../api/nodes/button/Button";
import { NodeUtils } from "../../../api/nodes/utils/NodeUtils";
import { WndMgr } from "../../../api/nodes/wnd/WndMgr";
import { StringUtils } from "../../../api/utils/StringUtils";
import { E_ItemID } from "../../../data/defs/item/E_ItemID";
import { MyServer } from "../../../data/MyServer";
import { E_AsyncEvent } from "../../../game/E_AsyncEvent";
import WndGetItemAction from "../../getItemAction/WndGetItemAction";
import { WndIconUtils } from "../../utils/WndIconUtils";

/**
 * 通用上列表
 */
export abstract class CommonTop2Layer {
    /**类型 */
    public static readonly ITEM_IDS = [E_ItemID.Copper ,E_ItemID.Diamonds, E_ItemID.Ore];

    /**
     * 初始化
     * @param node 
     */
    public static init(node: cc.Node): void {
        const bg = node.name === 'common_top_2' ? node : NodeUtils.getChildByName(node, 'common_top_2');
        const contents = bg.children[1].children;

        for (let i = 0, len = contents.length; i < len; i++) {
            const icon = contents[i].children[0];
            const word = contents[i].children[1].getComponent(cc.Label);

            Button.addDefaultListener(icon, () => {
                this.click(i);
            });

            const itemID = this.ITEM_IDS[i];
            let path = WndIconUtils.getItemIconUrl(itemID)
            Loader.loadDynamicSprite(icon, path);
            const update = () => {
                word.string = StringUtils.getBigNumberShow(MyServer.sdPlayer.getItemNum(itemID));
            };
            update();
            IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), word.node, (id: number) => {
                if (itemID === id) {
                    update();
                }
            });
        }
        this.listenGetItemEff(bg.children[1]);

    }

    //监听飘金币动画
    private static listenGetItemEff(node: cc.Node) {
        let self = this;
        //监听飘金币动画
        IAsync.on(IAsync.getEventId(E_AsyncEvent.E_getItemEff), node, (idList) => {
            let posArr: cc.Vec3[] = [];
            const contents = node;
            if (contents) {
                for (let i = 0; i < contents.childrenCount; i++) {
                    const targetNode = contents.children[i].children[0];
                    let pos = self.getItemPos(node, targetNode);
                    posArr.push(pos);
                }
            }
            if (posArr.length > 0) {
                WndGetItemAction.open(posArr, idList);
            }
        });
    }

    //获取item相对于界面根节点位置
    private static getItemPos(root: cc.Node, child: cc.Node) {
        let childNode = child;
        let wp = childNode.parent.convertToWorldSpaceAR(childNode.position);
        //金币移动到的位置
        let np = WndMgr.getBaseLayer().convertToNodeSpaceAR(wp);
        return cc.v3(np.x, np.y);
    }

    /**
     * 点击
     * @param index 
     */
    private static click(index: number): void {

    }
}