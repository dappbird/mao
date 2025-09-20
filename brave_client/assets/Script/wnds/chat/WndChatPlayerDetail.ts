import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_GameBaseAttr } from "../../data/defs/com/E_GameBaseAttr";
import { PlayerSnapshot } from "../../data/struct/PlayerSnapshot";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndDescUtils } from "../utils/WndDescUtils";


/**
 *聊天 玩家属性
 */
export class WndChatPlayerDetail extends PrefabUIWnd {
    /**玩家信息 */
    playerSnapshot: PlayerSnapshot;
    public init(playerSnapshot: PlayerSnapshot): void {
        this.playerSnapshot = playerSnapshot;
        this.loadUIPrefab('chat/chatPlayer_detail');
    }

    protected initPrefabUI(node: cc.Node): void {

        NodeUtils.touchNodesOutside([node.children[0]], this);

        //提示按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_tip');
            Button.addDefaultListener(btn, () => {
                //TODO
                SuspendTip.add('功能暂未开放，敬请期待');
            });
        }
        const setv = (name: string, idx: E_GameBaseAttr, strPer?: string) => {
            let attrNum = NodeUtils.getChildByName(node, 'attr_' + name);
            const label = attrNum.getComponent(cc.Label);
            let title = attrNum.parent.getComponent(cc.Label);
            const v = this.playerSnapshot.getAttribute(idx);
            title.string = WndDescUtils.getAttrDesc(idx) + '：';
            label.string = StringUtils.getBigNumberShow(v) + (strPer ? strPer : '');
        };

        //基础
        setv('hp', E_GameBaseAttr.hp);
        setv('hp_regen', E_GameBaseAttr.hpRegen);
        setv('dribble_regen', E_GameBaseAttr.dribbleRegen);
        setv('block_regen', E_GameBaseAttr.blockRegen);

        setv('mana', E_GameBaseAttr.mana);
        setv('mana_regen', E_GameBaseAttr.manaRegen);
        setv('crit_regen', E_GameBaseAttr.critRegen);
        setv('dodge_regen', E_GameBaseAttr.dodgeRegen);

        //攻击
        setv('atk_phy', E_GameBaseAttr.phyAtk);
        setv('atk_fire', E_GameBaseAttr.fireAtk);
        setv('atk_ice', E_GameBaseAttr.iceAtk);
        setv('atk_light', E_GameBaseAttr.lightAtk);

        setv('hit', E_GameBaseAttr.hit, '%');
        setv('dribble', E_GameBaseAttr.dribble, '%');
        setv('quick', E_GameBaseAttr.quick, '%');
        setv('crit', E_GameBaseAttr.crit, '%');

        //生存
        setv('def_phy', E_GameBaseAttr.phyDef, '%');
        setv('def_fire', E_GameBaseAttr.fireDef, '%');
        setv('def_ice', E_GameBaseAttr.iceDef, '%');
        setv('def_light', E_GameBaseAttr.lightDef, '%');

        setv('block', E_GameBaseAttr.block, '%');
        setv('dodge', E_GameBaseAttr.dodge, '%');
        setv('res', E_GameBaseAttr.res, '%');

        //冒险  两个百分比

        //attr_kill_hp_regen
        //attr_kill_mana_regen


    }
}