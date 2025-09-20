import { IAsync } from "../api/event/IAsync";
import { Loader } from "../api/io/Loader";
import { Button } from "../api/nodes/button/Button";
import { NodeUtils } from "../api/nodes/utils/NodeUtils";
import { ApiUtils } from "../api/utils/ApiUtils";
import { StringUtils } from "../api/utils/StringUtils";
import { CDItem } from "../data/excel/CDItem";
import { CDPet } from "../data/excel/CDPet";
import { E_Quality } from "../data/defs/com/E_Quality";
import { E_ItemType } from "../data/defs/item/E_ItemType";
import { MyServer } from "../data/MyServer";
import { SDDrop } from "../data/server/SDDrop";
import { SDEquip } from "../data/server/SDEquip";
import { Equip } from "../data/struct/Equip";
import { Pet } from "../data/struct/Pet";
import { E_AsyncEvent } from "../game/E_AsyncEvent";
import { SuspendTip } from "../wnds/com/SuspendTip";
import { WndEquipDetail } from "../wnds/equip/detail/WndEquipDetail";
import { WndEquipPossible } from "../wnds/equip/detail/WndEquipPossible";
import { WndItemDetail } from "../wnds/item/WndItemDetail";
import { WndIconUtils } from "../wnds/utils/WndIconUtils";
import { WndTujianPetDetail } from "../wnds/tujian/WndTujianPetDetail";
import { SDPet } from "../data/server/SDPet";


/**
 * 文字显示类型
 */
export const enum E_ComItemNodeLabel {
    /**左下 */
    LeftBottom,
    /**右上 */
    RightTop,
}




/**
 * 通用物品框工具
 */
export abstract class ComItemNodeUtils {


    /**
     * 客户端掉落
     * @param node 
     * @param drop 
     * @param index 
     */
    public static updateClientDrop(node: cc.Node, drop: SDDrop, index: number): void {

        const idList = drop.uniqIds;

        for (let itemType = 0, len = idList.length; itemType < len; itemType++) {
            const list = idList[itemType];
            if (index >= list.length) {
                index -= list.length;
            }
            else {
                this.updateInfo(itemType, list[index], node, undefined, 0, false, true);
                return;
            }
        }

        //消耗品
        {
            const ks = drop.itemMap.getKeys();
            const vs = drop.itemMap.getValues();
            const itemConfig = CDItem.getData(ks[index]);
            if (itemConfig) {
                this.updateInfo(itemConfig.itemType, ks[index], node, undefined, 0, false, true, vs[index]);
            }
        }
    }

    /**
     * 创建通用物品框
     * @param type 道具类型
     * @param id  道具ID
     * @param node  节点
     * @param autoClickFlag 默认点击标签
     * @param labelShowType 数量显示类型 默认已拥有的
     * @param autoUpdate 
     * @param isConfigID 
     * @param count  数量
     * @param otherEquip  查看别人的装备
     * @returns 
     */
    public static updateInfo(
        type: E_ItemType,
        id: number,
        node: cc.Node,
        autoClickFlag = 'default',
        labelShowType = -1,
        autoUpdate = false,
        isConfigID = false,
        count = 0,
        otherEquip: Equip = null
    ): void {

        let itemConfig: CDItem = null;
        let petConfig: CDPet = null;
        let equip: Equip = null;
        let pet: Pet = null;

        let fromMail = false;

        switch (type) {
            case E_ItemType.Equip:
                {
                    if (isConfigID) {
                        itemConfig = CDItem.getData(id);
                    }
                    else {
                        if (otherEquip) {
                            equip = otherEquip;
                        } else {
                            equip = MyServer.sdPlayer.equipManager.getEquip(id);
                        }
                        if (!equip) {
                            equip = SDEquip.getEquipInBagFullMail(MyServer.sdPlayer, id);
                            if (equip) {
                                fromMail = true;
                            }
                        }
                        if (equip) {
                            itemConfig = CDItem.getData(equip.configId);
                        }
                    }
                }
                break;

            case E_ItemType.Pet:
                {
                    if (isConfigID) {
                        petConfig = CDPet.getData(id);
                    }
                    else {
                        pet = MyServer.sdPlayer.petManager.getPet(id);
                        if (pet) {
                            petConfig = CDPet.getData(pet.configId);
                        }
                    }
                }
                break;

            default:
                itemConfig = CDItem.getData(id);
                break;
        }

        const children = node.children;
        const qualityEnd = E_Quality.EnumCount - 2;

        //数据异常
        if (!itemConfig
            && !petConfig) {
            Button.removeDefaultListener(node);
            for (let i = children.length - 1; i >= 0; i--) {
                children[i].active = i === qualityEnd;
            }
            return;
        }

        //品质
        node.active = true;
        for (let i = children.length - 1; i >= qualityEnd; i--) {
            children[i].active = true;
        }

        const icon = NodeUtils.getChildByName(node, 'icon');
        if (itemConfig) {
            this.loadQualityBg(node, equip ? equip.quality : itemConfig.color);
            this.loadItemIconRes(icon, itemConfig);
        }
        else if (petConfig) {
            //TODO 怎么显示的问题
            this.loadQualityBg(node, pet ? pet.quality : petConfig.color);
            this.loadPetIconRes(icon, petConfig);
        }

        this.updateLabels(type, id, node, labelShowType, autoUpdate, isConfigID, otherEquip);

        //显示数量
        if (!autoUpdate && isConfigID && count > 0) {
            this.updateNumLvLabel(node, StringUtils.getBigNumberShow(count), true, true);
        }

        //按键响应
        {
            Button.removeDefaultListener(node);
            if (autoClickFlag) {
                if (autoClickFlag === 'default') {
                    Button.addDefaultListener(node, () => {
                        this.defaultClick(type, id, isConfigID);
                    });
                }
                else {
                    Button.addDefaultListener(node, () => {
                        IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.ITEM_CUSTOM_CLICK), autoClickFlag, id, type, node);
                    });
                }
                const btn = node.getComponent(cc.Button);
                if (btn) {
                    btn.zoomScale = 1 + 0.13 * Math.min(node.parent.scaleX * 0.36, 1);
                }
            }
        }
    }


    /**
     * 加载品质框
     * @param node 
     * @param quality 
     */
    private static loadQualityBg(node: cc.Node, quality: E_Quality): void {
        for (let i = 1; i < E_Quality.EnumCount; i++) {
            const qn = NodeUtils.getChildByName(node, 'p' + i);
            if (qn) {
                qn.active = quality === i;
            }
        }
    }


    /**
     * 载入图标
     * @param node 
     * @param itemConfig 
     */
    public static loadItemIconRes(node: cc.Node, itemConfig: CDItem | number): void {
        if (!(itemConfig instanceof CDItem)) {
            itemConfig = CDItem.getData(itemConfig);
        }
        if (!itemConfig || !itemConfig.icon || itemConfig.icon.length === 0) {
            return;
        }
        node.opacity = 0;

        const url = WndIconUtils.getItemIconUrl(itemConfig);
        Loader.loadDynamicSprite(node, url, () => {
            if (!ApiUtils.isDestroyed(node)) {
                node.opacity = 255;
            }
        });
    }


    /**
    * 载入图标
    * @param node 
    * @param config 
    */
    public static loadPetIconRes(node: cc.Node, config: Pet | CDPet | number): void {
        node.opacity = 0;
        Loader.loadDynamicSprite(node, WndIconUtils.getPetIcon(config), () => {
            if (!ApiUtils.isDestroyed(node)) {
                node.opacity = 255;
            }
        });
    }


    /**
     * 更新文字显示
     * @param type 
     * @param id 
     * @param node 
     * @param labelShowType 
     * @param autoUpdate 
     */
    private static updateLabels(type: E_ItemType, id: number, node: cc.Node, labelShowType: number, autoUpdate: boolean, isConfigID: boolean, otherEquip: Equip): void {
        const lvl = NodeUtils.getChildByName(node, 'lv').getComponent(cc.Label);
        let strengthL: cc.Label | cc.RichText = NodeUtils.getChildByName(node, 'pinzhi').getComponent(cc.Label);
        if (!strengthL) {
            strengthL = NodeUtils.getChildByName(node, 'pinzhi').getComponent(cc.RichText);
        }
        lvl.node.active = false;
        strengthL.node.active = false;

        IAsync.offCaller(node);

        switch (type) {
            default:
                {
                    const active = labelShowType < 0 || (0 < (labelShowType & (1 << E_ComItemNodeLabel.LeftBottom)));
                    if (active) {
                        lvl.node.active = active;
                        const update = (uid: number, num: number) => {
                            if (uid === id) {
                                this.updateNumLvLabel(node, StringUtils.getBigNumberShow(num), false, true);
                            }
                        };
                        update(id, MyServer.sdPlayer.getItemNum(id));
                        if (autoUpdate) {
                            IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), node, update);
                        }
                    }
                }
                break;

            case E_ItemType.Equip:
                {
                    const lvActive = labelShowType < 0 || (0 < (labelShowType & (1 << E_ComItemNodeLabel.LeftBottom)));
                    const strengthActive = labelShowType < 0 || (0 < (labelShowType & (1 << E_ComItemNodeLabel.RightTop)));

                    lvl.node.active = lvActive;
                    strengthL.node.active = strengthActive;

                    if (lvActive || strengthActive) {
                        if (isConfigID) {
                            if (lvActive) {
                                this.updateNumLvLabel(node, 'Lv.1', false, false);
                            }
                            if (strengthActive) {
                                const stremgth = 0;
                                strengthL.string = stremgth > 0 ? ('+' + stremgth) : '';
                            }
                        }
                        else {
                            const update = (uid: number) => {
                                if (uid !== id) {
                                    return;
                                }
                                let equip = SDEquip.getEquipById(MyServer.sdPlayer, id);
                                if (otherEquip) {
                                    equip = otherEquip;
                                }
                                if (!equip) {
                                    return;
                                }
                                if (lvActive) {
                                    let lv = equip.level;
                                    this.updateNumLvLabel(node, 'Lv.' + lv, false, false);
                                }
                                if (strengthActive) {
                                    const stremgth = equip.streng;
                                    strengthL.string = stremgth > 0 ? ('+' + stremgth) : '';
                                }
                            };
                            update(id);
                            if (id >= 0 && autoUpdate) {
                                IAsync.on(IAsync.getEventId(E_AsyncEvent.Equip_Update), node, update);
                            }
                        }
                    }
                }
                break;

            case E_ItemType.Pet:
                {
                    const lvActive = labelShowType < 0 || (0 < (labelShowType & (1 << E_ComItemNodeLabel.LeftBottom)));
                    const strengthActive = labelShowType < 0 || (0 < (labelShowType & (1 << E_ComItemNodeLabel.RightTop)));

                    lvl.node.active = lvActive;
                    strengthL.node.active = strengthActive;

                    if (lvActive || strengthActive) {
                        const update = (uid: number) => {
                            if (uid !== id) {
                                return;
                            }
                            const pet = MyServer.sdPlayer.petManager.getPet(id);
                            if (!pet) {
                                return;
                            }
                            if (lvActive) {
                                this.updateNumLvLabel(node, 'Lv.' + pet.petLevel, false, false);
                            }
                            if (strengthActive) {
                                const stremgth = pet.evolutionLevel;         //TODO 具体显示什么未确定 pet.wakeLevel
                                strengthL.string = stremgth > 0 ? ('+' + stremgth) : '';
                            }
                        };
                        update(id);
                        if (id >= 0 && autoUpdate) {
                            IAsync.on(Pet.TOTAL_EVENT_ID, node, update);
                        }
                    }
                }
                break;
        }
    }


    /**
     * 置数量等级显示
     * @param node 
     * @param content 
     * @param activeLabel 
     * @param inRight 
     */
    public static updateNumLvLabel(node: cc.Node, content: string, activeLabel: boolean, inRight: boolean): void {
        const lvl = NodeUtils.getChildByName(node, 'lv').getComponent(cc.Label);
        lvl.string = content;
        if (inRight) {
            lvl.node.x = 45;
            lvl.node.anchorX = 1;
        }
        else {
            lvl.node.x = -45;
            lvl.node.anchorX = 0;
        }
        if (activeLabel) {
            lvl.node.active = true;
        }
    }


    /**
     * 默认点击
     * @param type 
     * @param id 
     * @param isConfigID 
     */
    public static defaultClick(type: E_ItemType, id: number, isConfigID: boolean): void {

        switch (type) {
            case E_ItemType.Equip:
                {
                    if (id > 0) {
                        if (isConfigID) {
                            WndEquipPossible.open(id);
                        }
                        else {
                            WndEquipDetail.open(id);
                        }
                    }
                    else {
                        SuspendTip.add('请联系技术处理');
                    }
                }
                break;
            case E_ItemType.Pet:
                {
                    if (id > 0 && isConfigID) {
                        WndTujianPetDetail.open(id, null);
                    }
                    else {
                        const pet = MyServer.sdPlayer.petManager.getPet(id);
                        WndTujianPetDetail.open(pet.configId, null);
                    }
                }
                break;
            default:
                WndItemDetail.open(id);
                break;
        }
    }
}
