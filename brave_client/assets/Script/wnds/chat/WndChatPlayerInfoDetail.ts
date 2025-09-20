import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewConfiguration, ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { E_EquipPos } from "../../data/defs/equip/E_EquipPos";
import { E_ItemType } from "../../data/defs/item/E_ItemType";
import { E_TrainPos } from "../../data/defs/train/E_TrainPos";
import { PlayerSnapshot } from "../../data/struct/PlayerSnapshot";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { WndEquipDetail } from "../equip/detail/WndEquipDetail";
import { WndEquipPossible } from "../equip/detail/WndEquipPossible";
import { WndChatPlayerDetail } from "./WndChatPlayerDetail";

/**
 * 聊天 角色详细
 */
export class WndChatPlayerInfoDetail extends PrefabUIWnd {
    /**已穿戴节点 */
    protected wearedNodeList: cc.Node[] = [];

    /**玩家信息 */
    PlayerSnapshot: PlayerSnapshot;

    public init(PlayerSnapshot: PlayerSnapshot): void {
        this.PlayerSnapshot = PlayerSnapshot;
        this.loadUIPrefab('chat/chat_playerInfoDetail');
    }

    protected initPrefabUI(node: cc.Node): void {

        NodeUtils.touchNodesOutside([node], this);

        const title = NodeUtils.getChildByName(node, 'title');
        title.getComponent(cc.Label).string = LanguageUtils.getV(2112);
        let zhanli_num = NodeUtils.getChildByName(node, 'zhanli_num');
        zhanli_num.getComponent(cc.Label).string = this.PlayerSnapshot.playerInfo.fightScore + '';
        //提示按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_tip');
            Button.addDefaultListener(btn, () => {
                WndChatPlayerDetail.open(this.PlayerSnapshot);
            });
        }

        //上阵宠物
        {
            let petTitle = NodeUtils.getChildByName(node, 'petTitle');
            petTitle.getComponent(cc.Label).string = LanguageUtils.getV(2114);
            let scroll_view_root = NodeUtils.getChildByName(petTitle, 'scroll_view_root');
            let wupinkuang_01 = NodeUtils.getChildByName(node, 'wupinkuang_01');
            let values = this.PlayerSnapshot.petManager.getFightingPetValues();
            //生成列表
            const getCellTypeID = (idx: number, typeID: number[]) => {
                if (idx >= 0 && idx < values.length) {
                    typeID[0] = 0;
                    typeID[1] = idx;
                }
                else {
                    typeID[0] = -1;
                    typeID[1] = -1;
                }
            };

            const updateCell = (type: number, idx: number, cell: cc.Node) => {
                ComItemNodeUtils.updateInfo(E_ItemType.Pet, values[idx].configId, cell, 'default', 0, false, true);
            };
            const innerViewConfig: ScrollViewConfiguration = { cellDx: 15, autoInMiddle: true };
            const ctrl = ScrollViewUtils.createCells(scroll_view_root, wupinkuang_01, getCellTypeID, updateCell, false, innerViewConfig,);
            ctrl.resetCapacity(values.length);
        }


        //训练等级
        {
            let petTitle = NodeUtils.getChildByName(node, 'trainTitle');
            petTitle.getComponent(cc.Label).string = LanguageUtils.getV(2115);
            let scroll_view_root = NodeUtils.getChildByName(petTitle, 'scroll_view_root');
            let trainIcon = NodeUtils.getChildByName(node, 'trainIcon');
            //生成列表
            const getCellTypeID = (idx: number, typeID: number[]) => {
                if (idx >= 0 && idx < E_TrainPos.EnumCount) {
                    typeID[0] = 0;
                    typeID[1] = idx;
                }
                else {
                    typeID[0] = -1;
                    typeID[1] = -1;
                }
            };

            const updateCell = (type: number, idx: number, cell: cc.Node) => {
                let sp = NodeUtils.getChildByName(cell, 'sp');
                let lv = NodeUtils.getChildByName(cell, 'lv');
                let curlv = this.PlayerSnapshot.train.getLevel(idx);
                lv.getComponent(cc.Label).string = 'lv.' + curlv;
                sp.children[idx].active = true;
            };
            const innerViewConfig: ScrollViewConfiguration = { cellDx: 15, autoInMiddle: true };
            const ctrl = ScrollViewUtils.createCells(scroll_view_root, trainIcon, getCellTypeID, updateCell, false, innerViewConfig,);
            ctrl.resetCapacity(E_TrainPos.EnumCount);
        }
        //八个部位的装备
        this.initWear();
    }

    /**
     * 已穿装备
     */
    public initWear(): void {
        //更新信息
        const updateWear = (pos: E_EquipPos) => {
            const em = this.PlayerSnapshot.equipManager;
            const equip = em.getWearEquip(pos);
            if (!equip) {
                return;
            }
            const wid = equip.equipId;
            const configID = equip.configId;
            const node = this.getWearNode(pos);
            let cell = this.wearedNodeList[pos];

            if (wid === 0) {
                node.active = true;
                if (cell) {
                    cell.active = false;
                }
            }
            else {
                node.active = false;
                if (!cell) {
                    const res = NodeUtils.getChildByName(this.prefabUINode, 'wupinkuang_03');
                    cell = this.wearedNodeList[pos] = NodeUtils.instantiate(res);
                    cell.x = node.x;
                    cell.y = node.y;
                    cell.zIndex = 1;//node.zIndex;
                    node.parent.addChild(cell);
                }
                cell.active = true;
                ComItemNodeUtils.updateInfo(E_ItemType.Equip, wid, cell, 'default', 1, false, false, 0, equip);
                Button.addDefaultListener(cell, () => {
                    WndEquipPossible.open(configID);
                })


            }
        };

        for (let i = E_EquipPos.Unknown + 1; i < E_EquipPos.EnumCount; i++) {
            updateWear(i);
        }

    }

    /**
   * 获取穿戴位置
   * @param pos 
   * @returns 
   */
    private getWearNode(pos: E_EquipPos): cc.Node {
        let children = NodeUtils.getChildByName(this.prefabUINode, 'wupinkuang_02').children;
        switch (pos) {
            case E_EquipPos.Helmet: return children[1];
            case E_EquipPos.Necklace: return children[0];
            case E_EquipPos.Ring: return children[4];
            case E_EquipPos.Clothes: return children[5];
            case E_EquipPos.Glove: return children[2];
            case E_EquipPos.Weapon: return children[3];
            case E_EquipPos.Shield: return children[6];
            case E_EquipPos.Shoes: return children[7];
            default: return null;
        }
    }
}