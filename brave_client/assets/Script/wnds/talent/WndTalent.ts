import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { E_TalentConfig } from "../../data/defs/lord/E_TalentConfig";
import { MyServer } from "../../data/MyServer";
import { SDTalent } from "../../data/server/SDTalent";
import { E_Talent, Talent } from "../../data/struct/Talent";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { WndRuleTips } from "../com/WndRuleTips";
import TalentIconComp from "./TalentIconComp";
import WndPointReset from "./WndPointReset";
import WndtalentDetail from "./WndtalentDetail";


const { ccclass, property } = cc._decorator;

@ccclass
export default class WndTalent extends PrefabUIWnd {

    //天赋icon对应的id列表
    private redIconIdList: number[] = [1, 5, 9, 13, 17];
    private blueIconIdList: number[] = [3, 7, 11, 15, 19];
    private purpleIconIdList: number[] = [2, 6, 10, 14, 18];
    private yellowIconIdList: number[] = [4, 8, 12, 16, 20];
    private greenIconIdList: number[] = [21, 25, 23, 27, 24, 28, 22, 26];

    private iconNodeList: cc.Node[] = [];//icon节点列表
    private iconIdList: number[] = []; //iconID列表
    talentLb: cc.Node;
    lvLb: cc.Node;
    /**
     * 初始化窗体
     */
    public init(): void {
        this.fullScreen = true;
        this.loadUIPrefab('tianfu/tianfu');
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        //监听数字变化
        IAsync.on(Talent.EVENT_ID, this, (idx, args1) => {
            this.updateIconLv();
            if (idx == E_Talent.USE_POINT_COUNT) {
                this.updateTalentPoint();
            } else if (idx == E_Talent.TALENT_LEVEL) {
                this.updateAbilityNum();
            }
        });

        NodeUtils.touchNodesOutside([node], this);
        this.clickBackBtn(node);
        //标题
        let titleWord = NodeUtils.getChildByName(node, 'word');
        titleWord.getComponent(cc.Label).string = LanguageUtils.getV(651);
        //当前未使用天赋点
        this.talentLb = NodeUtils.getChildByName(node, 'tianfudian_lb');
        this.talentLb.getComponent(cc.Label).string = LanguageUtils.getV(652) + ':' + SDTalent.getUnUseTalentPoint(MyServer.sdPlayer);

        //重置天赋按钮
        let change_btn = NodeUtils.getChildByName(node, 'change_btn');
        Button.addDefaultListener(change_btn, () => {
            WndPointReset.open();
        })
        //规则
        let tishi_02 = NodeUtils.getChildByName(node, 'tishi_02');
        Button.addDefaultListener(tishi_02, () => {
            WndRuleTips.open(LanguageUtils.getV(700003));
        })

        this.initIconList();
        this.initAbilityInfo();

    }

    //能力值信息
    private initAbilityInfo() {
        let title = NodeUtils.getChildByName(this.prefabUINode, 'ability_title');
        this.lvLb = NodeUtils.getChildByName(this.prefabUINode, 'ability_lv');
        let curLv = MyServer.sdPlayer.talent.getTalentLevel(E_TalentConfig.MiddleTalentID);
        title.getComponent(cc.Label).string = '能力值';
        this.lvLb.getComponent(cc.Label).string = 'Lv.' + curLv;
        let btn = NodeUtils.getChildByName(this.prefabUINode, 'guide_tianfu_nengliang');
        Button.addDefaultListener(btn, () => {
            let detailInfo = { id: E_TalentConfig.MiddleTalentID, iconBgPath: 'images/tianfu/nengliang', iconPath: null, } //技能图标没有配表
            WndtalentDetail.open(detailInfo);
        })
    }

    //更新能力值等级
    public updateAbilityNum() {
        this.lvLb.getComponent(cc.Label).string = 'Lv.' + MyServer.sdPlayer.talent.getTalentLevel(E_TalentConfig.MiddleTalentID);
    }

    //返回按钮
    private clickBackBtn(node: cc.Node): void {
        let backBtn = NodeUtils.getChildByName(node, 'btn_back');
        Button.addDefaultListener(backBtn, () => {
            this.close();
        })
    }

    //初始化icon列表
    private initIconList(): void {
        //列表配置信息
        let nodeNameAndIdList = [{ name: 'redNode', idList: this.redIconIdList }, { name: 'blueNode', idList: this.blueIconIdList },
        { name: 'yellowNode', idList: this.yellowIconIdList }, { name: 'purpleNode', idList: this.purpleIconIdList },
        { name: 'greenNode', idList: this.greenIconIdList }]
        for (let i = 0; i < nodeNameAndIdList.length; ++i) {
            let node = NodeUtils.getChildByName(this.prefabUINode, nodeNameAndIdList[i].name);
            this.setIcon(node, nodeNameAndIdList[i].idList);
        }
    }

    /**
     * 创建Icon
     * @param node ICON根节点
     * @param iconIdList iconID列表
     */
    private setIcon(node: cc.Node, iconIdList: number[]): void {
        let childList = node.children;

        for (let i = 0; i < childList.length; ++i) {
            Loader.loadRes('prefabs/tianfu/talentIcon', cc.Prefab, (err: any, res: cc.Prefab) => {
                if (res) {
                    let node = cc.instantiate(res);
                    let parent = childList[i];
                    let src = node.getComponent(TalentIconComp);
                    src.initAttr(iconIdList[i], parent);
                    this.iconNodeList.push(node);
                    this.iconIdList.push(iconIdList[i]);
                }
            })
        }
    }

    //更新icon数据
    public updateIconLv() {
        if (this.iconNodeList) {
            for (let i = 0; i < this.iconNodeList.length; ++i) {
                let src = this.iconNodeList[i].getComponent(TalentIconComp);
                src.initAttr(this.iconIdList[i]);
            }
        }
    }

    //更新天赋点
    public updateTalentPoint() {
        this.talentLb.getComponent(cc.Label).string = LanguageUtils.getV(652) + ':' + SDTalent.getUnUseTalentPoint(MyServer.sdPlayer);
    }


}