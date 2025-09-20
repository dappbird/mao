
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { StringUtils } from "../../api/utils/StringUtils";
import { CDLordTalent } from "../../data/excel/CDLordTalent";
import { CDSkill } from "../../data/excel/CDSkill";
import { E_ProtoTalent } from "../../data/defs/lord/E_ProtoTalent";
import { E_MsgCode } from "../../data/defs/proto/E_MsgCode";
import { MyServer } from "../../data/MyServer";
import { SDTalent } from "../../data/server/SDTalent";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { SuspendTip } from "../com/SuspendTip";
import { E_TalentIconColor, E_TalentIconShape } from "./E_Talent";
import WndtalentDetail from "./WndtalentDetail";
import { WndIconUtils } from "../utils/WndIconUtils";

const { ccclass, property } = cc._decorator;

@ccclass
export default class TalentIconComp extends cc.Component {

    private iconPath: string; //技能图标路径
    private iconBgPath: string; //技能图标背景路径

    @property(cc.Label)
    lvLb = null;

    public id: number; //天赋ID
    talentConfig: CDLordTalent;

    //初始化属性
    public initAttr(id: number, parent?: cc.Node): void {
        this.id = id;
        this.talentConfig = CDLordTalent.getData(id);
        if (parent) {
            this.node.parent = parent;
        }
        this.initView();
    }

    /**
     * 初始化界面
     */
    private initView(): void {
        this.updateIconFrames();
        this.setLv();
        this.setClickEvent();
        this.setIconState();
    }

    /**
     * 设置icon状态
     */
    private setIconState() {
        let node = this.node.getChildByName('tianfu_andi_c');
        if (!this.isUnlock()) {
            node.active = false;
            this.node.getChildByName('icon_spBg').gray = true;
        } else {
            node.active = true;
            this.node.getChildByName('icon_spBg').gray = false;
        }
    }

    /**
     * 设置技能等级
     */
    public setLv() {
        let maxLv = SDTalent.getTalentSkillMaxLevel(this.id);
        let curLv = MyServer.sdPlayer.talent.getTalentLevel(this.id);
        this.lvLb.string = StringUtils.getBigNumberShow(curLv) + '/' + StringUtils.getBigNumberShow(maxLv);
    }

    /**
     * 按钮点击
     */
    private setClickEvent() {
        Button.removeDefaultListener(this.node);
        Button.addDefaultListener(this.node, () => {
            let detailInfo = { id: this.id, iconBgPath: this.iconBgPath, iconPath: this.iconPath, }
            let type = SDTalent.isCanActivate(MyServer.sdPlayer, this.id);
            switch (type) {
                case E_MsgCode.TalentConfigNotFind:
                    SuspendTip.add('天赋配置未找到');
                    break;
                case E_ProtoTalent.Active:
                    WndtalentDetail.open(detailInfo);
                    break;
                case E_ProtoTalent.MSkillLvlNotEnough:
                    let needLv = StringUtils.getBigNumberShow(this.talentConfig.reqMSkillLv);
                    SuspendTip.add(LanguageUtils.getV(653).replace('%s', needLv));
                    break;
                case E_ProtoTalent.PreSKillLevelNotEnough:
                    for (let i = 0, len = this.talentConfig.reqSkill.length; i < len; i++) {
                        //前置天赋ID
                        const talentID = this.talentConfig.reqSkill[i];
                        ///前置天赋需要达到的级数
                        const talentLevel = this.talentConfig.reqSkillLv[i] || 0;
                        if (talentID > 0 && talentLevel > 0) {
                            const lv = MyServer.sdPlayer.talent.getTalentLevel(talentID);
                            //前置天赋等级没达到要求
                            if (lv < talentLevel) {
                                let talentConfig = CDLordTalent.getData(talentID);
                                let skillConfig = CDSkill.getData(talentConfig ? talentConfig.skillid : 105)//没配技能ID  随便用一个
                                let name = skillConfig ? LanguageUtils.getV(skillConfig.name) : '暂时没数据';
                                let des = LanguageUtils.getV(654);
                                des = des.replace('[%s]', name);
                                des = des.replace('%s', talentLevel.toString());

                                SuspendTip.add(des);
                                return;
                            }
                        }
                    }
                // case E_ProtoTalent.TalentPointNotEnough:
                //     SuspendTip.add('天赋点不足');
                //     break;
                default:
                    WndtalentDetail.open(detailInfo);
            }
        })
    }

    /**获取颜色类型图片地址索引
     * 
     * @param colorType 类型
     * @returns 
     */
    private getColorStr(colorType: number): string {
        switch (colorType) {
            case E_TalentIconColor.RED:
                return 'red';
            case E_TalentIconColor.BLUE:
                return 'blue'
            case E_TalentIconColor.YELLOW:
                return 'yellow';
            case E_TalentIconColor.GREEN:
                return 'green';
            case E_TalentIconColor.PURPLE:
                return 'purple';
            default:
                return undefined;
        }
    }

    /**获取形状图片地址索引
 * 
 * @param shapeType 形状类型
 * @returns 
 */
    private getShapStr(shapeType: number): string {
        switch (shapeType) {
            case E_TalentIconShape.CIRCLE:
                return 'Circle';
            case E_TalentIconShape.SQUARE:
                return 'Square';
            default:
                return undefined;
        }
    }

    //天赋是否解锁
    public isUnlock() {
        let isUnlock = SDTalent.isCanActivate(MyServer.sdPlayer, this.id);
        //等于0代表可以激活 马上激活
        if (isUnlock == 0) {
            // IAsync.on(Proto.reqTalentActivate(this.id), this, (eventID, code) => {
            //     if (0 === code) {
            //         SuspendTip.add('激活成功')
            //         this.setLv();
            //     }
            // });
            return true;

        } else if (isUnlock == E_ProtoTalent.Active) {
            return true;
        }
        return false;
    }

    //icon图片初始化
    public updateIconFrames() {
        let isLock = this.isUnlock();
        let colorStr = this.getColorStr(this.talentConfig.color);
        let shapeStr = this.getShapStr(this.talentConfig.skillType);
        let defaultIdx = isLock ? '_light' : '_default';
        this.iconBgPath = 'images/tianfu/icon/' + colorStr + shapeStr + defaultIdx;
        this.iconPath = WndIconUtils.getTalentIcon(this.talentConfig.icon);
        Loader.loadDynamicSprite(this.node.getChildByName('icon_sp'), this.iconPath);
        Loader.loadDynamicSprite(this.node.getChildByName('icon_spBg'), this.iconBgPath);
        let line = this.node.parent.getChildByName('line');
        if (line) {
            isLock ? line.active = true : line.active = false;
        }
    }
}
