
import { IAsync } from "../../../api/event/IAsync";
import { Loader } from "../../../api/io/Loader";
import { Button } from "../../../api/nodes/button/Button";
import { NodeUtils } from "../../../api/nodes/utils/NodeUtils";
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
import { E_AsyncEvent } from "../../../game/E_AsyncEvent";
import { Proto } from "../../../proto/Proto";
import { ColorUtils } from "../../../utils/ColorUtils";
import { ComItemNodeUtils } from "../../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../../utils/LanguageUtils";
import { QualityUtils } from "../../../utils/QualityUtils";
import { PrefabUIWnd } from "../../com/PrefabUIWnd";
import { SuspendTip } from "../../com/SuspendTip";
import { WndDescUtils } from "../../utils/WndDescUtils";
import { AudioMgr } from "../../../api/audio/AudioMgr";
import { E_Consts } from "../../../consts/Consts";
import { guideTool } from "../../guide/guideTool";
import { StringUtils } from "../../../api/utils/StringUtils";
import EquipUIComp from "../EquipUIComp";



/**
 * 装备详情
 */
export class WndEquipDetail extends PrefabUIWnd {
    /**装备ID */
    protected equipID = 0;
    /**在重铸模式下 */
    protected inReforgeMode = false;
    /**选择事件id */
    protected selectEventID: string = null;


    protected
    isShowBtn: boolean;

    public init(id: number, inReforge = false, selectEventID: string = null, showBtn: boolean = true): void {
        this.equipID = id;
        this.inReforgeMode = inReforge;
        this.selectEventID = selectEventID;
        this.isShowBtn = showBtn;
        this.loadUIPrefab('zhuangbei/equip_detail');
    }

    protected initPrefabUI(node: cc.Node): void {
        let equip = MyServer.sdPlayer.equipManager.getEquip(this.equipID);
        if (!equip) {
            equip = SDEquip.getEquipInBagFullMail(MyServer.sdPlayer, this.equipID);
        }
        if (!equip) {
            console.error('can not find equip with id = ' + this.equipID + '.');
            this.close();
            SuspendTip.add('找不到装备数据');
            return;
        }

        if (this.inReforgeMode) {
            this.initNode(node, this.equipID, 0, 0);
            NodeUtils.touchNodesOutside(node.children, this);
            return;
        }

        const equipConfig = CDEquipment.getData(equip.configId);
        const curWearID = MyServer.sdPlayer.equipManager.getWear(equipConfig.group);

        if (this.equipID === curWearID || curWearID === 0) {
            this.initNode(node, this.equipID, curWearID, 0);
            NodeUtils.touchNodesOutside(node.children, this);
        }
        else {
            const dx = 10;
            const rightNode = NodeUtils.instantiate(node);
            node.parent.addChild(rightNode);

            rightNode.x = node.children[0].width / 2 + dx;
            node.x = -rightNode.x;

            this.initNode(rightNode, this.equipID, curWearID, 1);
            this.initNode(node, curWearID, curWearID, -1);

            const h1 = node.children[0].height;
            const h2 = rightNode.children[0].height;
            if (h1 < h2) {
                node.y += (h2 - h1) / 2;
            }
            else {
                rightNode.y += (h1 - h2) / 2;
            }

            NodeUtils.touchNodesOutside([node.children[0], rightNode.children[0]], this);
        }
    }


    /**
     * 初始化面板
     * @param node 
     * @param id 
     * @param wearID 
     * @param showType 1 带左边的分数，-1-左，0-只有一个
     * @returns 
     */
    protected initNode(node: cc.Node, id: number, wearID: number, showType: number): number {
        let fromMail = false;
        let equip = MyServer.sdPlayer.equipManager.getEquip(id);
        if (!equip) {
            equip = SDEquip.getEquipInBagFullMail(MyServer.sdPlayer, this.equipID);
            if (equip) {
                fromMail = true;
            }
        }
        if (!equip) {
            return 0;
        }

        const quality = equip.quality;
        const itemConfig = CDItem.getData(equip.configId);
        const equipConfig = CDEquipment.getData(equip.configId);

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
            ComItemNodeUtils.updateInfo(E_ItemType.Equip, id, iconNode, null);
        }

        const levelAddCoef = SDEquip.getLevelAddCoef(equip);
        const strengthAddCoef = SDEquip.getStrengthenAddCoef(equip);
        let y = 0;

        //主属性
        {
            const k = equip.getMainAttributeKeys()[0];
            const v = equip.getMainAttribute(k);
            const label = NodeUtils.getChildByName(node, 'main_attr_title').getComponent(cc.Label);
            const label2 = NodeUtils.getChildByName(node, 'main_attr_value').getComponent(cc.Label);
            label.string = WndDescUtils.getAttrDesc(k);
            label2.string = '' + SDEquip.getAttrByValue(v, levelAddCoef, strengthAddCoef);

            const di = label.node.parent;
            y = di.y - di.height / 2;
        }

        //
        const division = NodeUtils.getChildByName(node, 'division');
        division.active = false;

        const rtnStartX = -140;
        const maxWidth = -2 * rtnStartX;
        const divisionDy = 2;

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
            // const rta = rt as any;
            // if (rta._updateRichTextWithMaxWidth) {
            //     rta._updateRichTextWithMaxWidth(content,maxWidth);
            // }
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

        createAttrs('attr_random', equip.getRandomAttributeKeys(), equip.getRandomAttributeValues(), strengthAddCoef);
        createAttrs('attr_base', equip.getBaseAttributeKeys(), equip.getBaseAttributeValues(), 0);

        //装备技能
        if (equipConfig.skill > 0) {
            const skillColor = cc.Color.WHITE// QualityUtils.getQualityColor(equipConfig.color);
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

        //装备描述
        {
            //表没有配文字不显示
            if (itemConfig.desc > 0) {
                let content = '';
                content += ColorUtils.addRichTextColor(LanguageUtils.getV(itemConfig.desc), new cc.Color().fromHEX('#22ffce'));
                createRt('skillDes_label', content);
            }

        }

        //装备强度
        {
            const curScore = SDEquip.getFightScore(equip);
            let bigNum = StringUtils.getBigNumberShow(curScore);
            const wearScore = SDEquip.getFightScore(MyServer.sdPlayer.equipManager.getEquip(wearID));
            const tipsSp = NodeUtils.getChildByName(node, 'tips');
            let content = '';
            if (showType > 0 && curScore !== wearScore) {

                if (wearScore < curScore) {
                    content += ColorUtils.addRichTextColor('装备强度: ' + bigNum, cc.Color.GREEN);
                    Loader.loadDynamicSprite(tipsSp, 'images/mianban/zhuangbei_shangsheng');
                    tipsSp.active = true;
                }
                else if (wearScore > curScore) {
                    content += ColorUtils.addRichTextColor('装备强度: ' + bigNum, cc.Color.RED);
                    Loader.loadDynamicSprite(tipsSp, 'images/mianban/zhuangbei_xiajiang');
                    tipsSp.active = true;
                } else {
                    tipsSp.active = false;;
                }
            }
            else {
                tipsSp.active = false;
                content += ColorUtils.addRichTextColor('装备强度: ' + bigNum, cc.Color.WHITE);
            }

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

        //按钮
        {
            let btn: cc.Node = null;

            if (showType === 0) {
                if (wearID === id) {
                    btn = NodeUtils.getChildByName(node, 'btn_remove');
                    if (!fromMail) {
                        Button.addDefaultListener(btn, () => {
                            this.removeEquip(this.equipID);
                        });
                    }
                }
                else {
                    if (this.inReforgeMode) {
                        btn = NodeUtils.getChildByName(node, 'btn_select');
                        if (!fromMail) {
                            Button.addDefaultListener(btn, () => {
                                this.selectEquip(this.equipID);
                            });
                        }
                    }
                    else {
                        btn = NodeUtils.getChildByName(node, 'btn_wear');
                        btn.name = guideTool.getGuideBtnNameByIdx(9);
                        if (!fromMail) {
                            Button.addDefaultListener(btn, () => {
                                this.wearEquip(id);
                            });
                        }
                    }
                }
            }
            else if (showType > 0) {
                btn = NodeUtils.getChildByName(node, 'btn_replace');
                if (!fromMail) {
                    Button.addDefaultListener(btn, () => {
                        let cb = (code: number) => {
                            if (code === 0) {
                                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.Equip_Resume), wearID);
                            }
                        }
                        this.wearEquip(this.equipID, cb);
                    });
                }
            }
            if (btn) {
                //btn.active = true;
                btn.active = this.isShowBtn;
                y -= 18;
                btn.y = y - btn.height / 2;
                y -= btn.height;

                if (fromMail) {
                    btn.gray = true;
                    Button.addDefaultListener(btn, () => {
                        SuspendTip.add('请先到邮件中领取装备');
                    });
                }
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


    /**
     * 卸下装备
     * @param id 
     */
    protected removeEquip(id: number): void {
        IAsync.on(Proto.reqRemoveEquip(id), this, (code: number) => {
            if (0 === code) {
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.Equip_Resume), id);
                IAsync.dispatch(EquipUIComp.EQUIPUICOMP_UPDATE_SHORT_DETAIL, this);
                this.close();
            }
            if (0 < code) {
                SuspendTip.add('装备未穿戴');
            }
            return true;
        });
    }


    /**
     * 穿戴装备
     * @param id 
     */
    protected wearEquip(id: number, cb?: Function): void {
        IAsync.on(Proto.reqWearEquip(id), this, (code: number, msg: any) => {
            if (cb) {
                cb(code);
                IAsync.dispatch(EquipUIComp.EQUIPUICOMP_UPDATE_SHORT_DETAIL, this);
            }
            if (0 === code) {
                AudioMgr.play('equip_chuandai', null, false, E_Consts.EFFGROUP);
                if (!cb) {
                    IAsync.dispatch(EquipUIComp.EQUIPUICOMP_UPDATE_SHORT_DETAIL, this);
                }
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.Equip_Hide), id);
                this.close();
            }
            else {
                switch (code) {
                    case 1:
                        SuspendTip.add('玩家等级未达到' + msg.i + '级');
                        break;
                    case 2:
                        SuspendTip.add('已达最大穿戴上限' + msg.i + '件');
                        break;
                    default:
                        break;
                }
            }
            return true;
        });
    }


    /**
     * 选择装备
     * @param id 
     */
    protected selectEquip(id: number): void {
        this.close();
        IAsync.dispatch(this.selectEventID, id);
    }
}