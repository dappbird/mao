

import { NodeUtils } from "../../../api/nodes/utils/NodeUtils";
import { StringUtils } from "../../../api/utils/StringUtils";
import { CDEquipment } from "../../../data/excel/CDEquipment";
import { CDEquipmentSuit, E_CDEquipmentSuit } from "../../../data/excel/CDEquipmentSuit";
import { CDItem } from "../../../data/excel/CDItem";
import { CDSkill } from "../../../data/excel/CDSkill";
import { E_UIConfig } from "../../../data/defines/E_UIConfig";
import { E_Quality } from "../../../data/defs/com/E_Quality";
import { E_ItemType } from "../../../data/defs/item/E_ItemType";
import { MyServer } from "../../../data/MyServer";
import { SDEquip } from "../../../data/server/SDEquip";
import { SDPlayer } from "../../../data/server/SDPlayer";

import { ColorUtils } from "../../../utils/ColorUtils";
import { ComItemNodeUtils } from "../../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../../utils/LanguageUtils";
import { QualityUtils } from "../../../utils/QualityUtils";
import { PrefabUIWnd } from "../../com/PrefabUIWnd";
import { SuspendTip } from "../../com/SuspendTip";
import { WndDescUtils } from "../../utils/WndDescUtils";
import { WndTujianTool } from "../../tujian/WndTujianTool";



/**
 * 装备详情-未生成
 */
export class WndEquipPossible extends PrefabUIWnd {

    /**装备配置ID */
    protected equipConfigID = 0;
    /**图鉴奖励 */
    protected handBookRewardData: number[];
    handBoolCb: Function;


    public init(id: number, cb?: Function, rewardDt?: number[]): void {
        this.equipConfigID = id;
        this.handBookRewardData = rewardDt;
        this.handBoolCb = cb;
        this.loadUIPrefab('zhuangbei/equip_possible');
    }

    protected initPrefabUI(node: cc.Node): void {
        const equipConfig = CDEquipment.getData(this.equipConfigID);
        const itemConfig = CDItem.getData(this.equipConfigID);
        if (!equipConfig || !itemConfig) {
            console.error('can not find equip config with id = ' + this.equipConfigID + '.');
            this.close();
            SuspendTip.add('找不到装备配置数据');
            return;
        }

        const quality = itemConfig.color;

        //名称
        {
            const label = NodeUtils.getChildByName(node, 'equip_name').getComponent(cc.Label);
            label.string = LanguageUtils.getV(itemConfig.name);
            label.node.color = QualityUtils.getQualityColor(quality);
        }

        //品质和类型
        {
            const label = NodeUtils.getChildByName(node, 'equip_type_desc').getComponent(cc.Label);
            label.string = QualityUtils.getQualityDesc(quality) + ' ' + WndDescUtils.getPosDesc(equipConfig.group);
        }

        //图标
        {
            const iconNode = NodeUtils.getChildByName(node, E_UIConfig.ComItemPrefabName);
            ComItemNodeUtils.updateInfo(E_ItemType.Equip, this.equipConfigID, iconNode, null, -1, false, true);
        }


        //TODO
        const equip = SDEquip.createNew(null, this.equipConfigID, 1);

        const levelAddCoef = SDEquip.getLevelAddCoef(equip);
        const strengthAddCoef = SDEquip.getStrengthenAddCoef(equip);
        let y = 0;

        //主属性
        {
            const label = NodeUtils.getChildByName(node, 'main_attr_title').getComponent(cc.Label);
            const label2 = NodeUtils.getChildByName(node, 'main_attr_value').getComponent(cc.Label);
            label.string = LanguageUtils.getV(248 + equipConfig.showAttributeType);

            const minv = StringUtils.getBigNumberShow(equipConfig.showAttributeNum[0] || 0);
            const maxv = StringUtils.getBigNumberShow(equipConfig.showAttributeNum[1] || 0);
            label2.string = minv + '~' + maxv;

            const di = NodeUtils.getChildByName(this.prefabUINode, 'zhuangbei_di');
            y = di.y - di.height / 2;
        }

        const rtnStartX = -140;
        const maxWidth = -2 * rtnStartX;
        const divisionDy = 2;

        //随机属性提示
        if (equipConfig.randomNum.length > 0) {
            let strv = LanguageUtils.getV(252, '随机%s-%s条属性');
            strv = strv.replace('%s', '' + equipConfig.randomNum[0]);
            strv = strv.replace('%s', '' + (equipConfig.randomNum[1] || equipConfig.randomNum[0]));

            const world = NodeUtils.getChildByName(node, 'attr_random_title').getComponent(cc.RichText);
            world.node.y = y - world.node.height / 2;
            world.string = strv;

            y -= world.node.height;
        }

        //分隔符标志
        const division = NodeUtils.getChildByName(node, 'division');
        division.active = false;

        let first = true;

        //创建富文本
        const createRt = (rtName: string, content: string) => {
            const rtn = NodeUtils.getChildByName(node, rtName);
            if (!content || content.length === 0) {
                rtn.active = false;
                return;
            }

            if (first) {
                first = false;
            }
            else {
                //添加分隔符
                const nd = NodeUtils.instantiate(division);
                nd.x = division.x;
                nd.y = y - nd.height / 2 - divisionDy;
                division.parent.addChild(nd);
                y -= nd.height + divisionDy * 2;
            }

            rtn.active = true;
            rtn.anchorX = 0;
            rtn.anchorY = 1;
            rtn.x = rtnStartX;
            rtn.y = y;

            const rt = rtn.getComponent(cc.RichText);
            rt.maxWidth = maxWidth;
            rt.string = content;

            //马上知道高度
            const rta = rt as any;
            if (rta._updateRichTextWithMaxWidth) {
                rta._updateRichTextWithMaxWidth();
            }
            y -= rtn.height;
        };

        //创建属性
        const createAttrs = (rtName: string, ks: number[], vs: number[], strengthAddCoef: number) => {
            let content: string = null;
            if (ks.length > 0) {
                for (let i = 0, len = ks.length; i < len; i++) {
                    const fv = SDEquip.getAttrByValue(vs[i], levelAddCoef, strengthAddCoef);
                    if (fv === 0) {
                        continue;
                    }
                    if (content) {
                        content += '\n';
                    }
                    else {
                        content = '';
                    }
                    content += WndDescUtils.getAttrDesc(ks[i]);
                    let isShowPercent = this.isShowPercent(ks[i]);
                    let num = isShowPercent ? (fv / 100) : fv;
                    content += (fv > 0 ? '+' : '') + num + (isShowPercent ? "%" : '');
                }
            }

            createRt(rtName, content);
        };

        //  createAttrs('attr_random', equip.getRandomAttributeKeys(), equip.getRandomAttributeValues(), strengthAddCoef);
        createAttrs('attr_base', equip.getBaseAttributeKeys(), equip.getBaseAttributeValues(), 0);

        //装备技能
        if (equipConfig.skill > 0) {
            const skillColor = QualityUtils.getQualityColor(equipConfig.color);
            const skillConfig = CDSkill.getData(equipConfig.skill);
            let content: string = null;

            if (!skillConfig) {
                console.error('can not find equipmengt suit skill config, id = ' + equipConfig.skill + '.');
            }
            else {
                content = '<color=#' + skillColor.toHEX() + '>';
                content += WndDescUtils.getEquipSkillDesc(equip, skillConfig);
                content += '</color>';
            }
            createRt('skill_label', content);
        }
        else {
            createRt('skill_label', null);
        }

        //套装
        const suit = CDEquipmentSuit.getData(equipConfig.suit);
        if (!suit) {
            createRt('suit_label', null);
            createRt('suit_skill_label', null);
        }
        else {
            let wearCount = 0;
            let needCount = 0;
            let suitEquipMaxQuality = E_Quality.White;
            //查找同套装的
            {
                let listContent: string = null;
                for (let i = E_CDEquipmentSuit.equipment_1; i <= E_CDEquipmentSuit.equipment_6; i++) {
                    const equipConfigID = suit.getAttr(i) as number;
                    if (equipConfigID === 0) {
                        continue;
                    }
                    const equipConfig = CDEquipment.getData(equipConfigID);
                    if (!equipConfig) {
                        console.error('can not find equipmengt suit equipment config, id = ' + equipConfigID + '.');
                        continue;
                    }

                    if (suitEquipMaxQuality < equipConfig.color) {
                        suitEquipMaxQuality = equipConfig.color;
                    }

                    const suiEquipItemConfig = CDItem.getData(equipConfigID);
                    if (!suiEquipItemConfig) {
                        console.error('can not find equipmengt suit item config, id = ' + equipConfigID + '.');
                        continue;
                    }

                    if (listContent) {
                        listContent += '\n';
                    }
                    else {
                        listContent = '';
                    }

                    const isWear = SDPlayer.getEquipByConfigID(MyServer.sdPlayer, equipConfigID);
                    const color = QualityUtils.getQualityColor(equipConfig.color);
                    if (isWear) {  //已穿
                        wearCount++;
                    }
                    needCount++;

                    listContent += '<color=#' + (isWear ? color.toHEX() : ColorUtils.getGrayColor(color).toHEX()) + '>';
                    listContent += LanguageUtils.getV(suiEquipItemConfig.name) + '</color>';
                }

                const content = LanguageUtils.getV(suit.name) + '(' + wearCount + '/' + needCount + ')\n' + listContent;
                createRt('suit_label', content);
            }

            //套装技能
            {
                let count = 0;
                let content: string = null;
                for (let i = E_CDEquipmentSuit.skill_1; i <= E_CDEquipmentSuit.skill_3; i++) {
                    const skillConfigID = suit.getAttr(i) as number;
                    if (skillConfigID === 0) {
                        continue;
                    }

                    const skillConfig = CDSkill.getData(skillConfigID);
                    if (!skillConfig) {
                        console.error('can not find equipmengt suit skill config, id = ' + skillConfigID + '.');
                        continue;
                    }

                    const skillColor = QualityUtils.getQualityColor(suitEquipMaxQuality);

                    if (count++ !== 0) {
                        content += '\n';
                    }
                    else {
                        content = '';
                    }
                    content += '<color=#';
                    content += (count + 1 <= wearCount) ? skillColor.toHEX() : ColorUtils.getGrayColor(skillColor).toHEX();
                    content += '>  (' + count + ') ' + LanguageUtils.getV(skillConfig.name) + ':' + WndDescUtils.getEquipSkillDesc(equip, skillConfig);
                    content += '</color>';
                }
                createRt('suit_skill_label', content);
            }
        }

        //装备强度
        {
            const curScore = SDEquip.getFightScore(equip);
            let content = '装备强度: ';
            content += ColorUtils.addRichTextColor('' + curScore, cc.Color.WHITE);
            createRt('strength_label', content);
        }

        //装备等级
        {
            const level = equip.level;
            if (level > 0) {
                createRt('level_label', '需要等级: ' + level);
            }
            else {
                createRt('level_label', null);
            }
        }

        //根据长度，动态调整背景
        {
            const bg = node.children[0];
            const maxy = bg.height / 2;
            const miny = y - 20;
            const height = maxy - miny;
            const dy = (height - bg.height) / 2;
            bg.height = height;

            //所有子物件位移
            const cs = bg.children;
            for (let i = cs.length - 1; i >= 0; i--) {
                cs[i].y += dy;
            }

            NodeUtils.touchNodesOutside(node.children, this);
        }

        //图鉴领奖励
        if (this.handBookRewardData && this.handBookRewardData.length > 0) {
            let zhuangbei_zhuangshi_02 = NodeUtils.getChildByName(this.prefabUINode, 'zhuangbei_zhuangshi_02');
            WndTujianTool.setTujianRewardNodeState(this.handBookRewardData, zhuangbei_zhuangshi_02, this.handBoolCb);
        }

    }
    /**是否显示属性百分号 */
    private isShowPercent(i) {
        let et = i;
        if ((et >= 5 && et <= 8) || (et >= 12 && et <= 19) || (et >= 26 && et <= 30)) {
            return true;
        }
        return false;
    }

}