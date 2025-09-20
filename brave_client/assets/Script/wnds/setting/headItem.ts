import { Loader } from "../../api/io/Loader";
import { WndIconUtils } from "../utils/WndIconUtils";

const { ccclass, property } = cc._decorator;
@ccclass
export default class headItem extends cc.Component {
    private iconID: number = 0;  //头像ID

    /**设置头像 */
    public initAttr(iconID): void {
        this.iconID = iconID;
        let path = WndIconUtils.getPlayerHeadIconUrl(iconID);
        Loader.loadDynamicSprite(this.node.children[0], path);
    }

    public getIdx() {
        return this.iconID;
    }
}
