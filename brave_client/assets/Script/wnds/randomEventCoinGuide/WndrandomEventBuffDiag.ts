import { Loader } from "../../api/io/Loader";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ITimer } from "../../api/timer/ITimer";
import { CDRandomEvent } from "../../data/excel/CDRandomEvent";
import { CDSkillEffect } from "../../data/excel/CDSkillEffect";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { WndIconUtils } from "../utils/WndIconUtils";


/**随机事件BUFF */
export class WndrandomEventBuffDiag extends PrefabUIWnd {
    randomData: CDRandomEvent;
    public init(randomData: CDRandomEvent): void {
        this.randomData = randomData;
        this.loadUIPrefab('ui/com/randomEventBuffDiag');
    }

    /**UI初始化 */
    protected initPrefabUI(node: cc.Node) {
        //点击区域外关闭
        NodeUtils.touchNodesOutside([node.getChildByName('bg')], this);
        let p2 = this.randomData.param_2;
        let config = CDSkillEffect.getData(p2);
        let iconPath = config ? config.icon : 1211001;
        let url = WndIconUtils.getBattleBuffIcon(iconPath);
        let icon = NodeUtils.getChildByName(node, 'buff_icon');
        let des = NodeUtils.getChildByName(node, 'des');
        Loader.loadDynamicSprite(icon, url);
        des.getComponent(cc.Label).string = config ? LanguageUtils.getV(this.randomData.desc_2) : '';
        ITimer.frameLoop(60 * 5, this, () => {
            this.close();
        })
    }

}
