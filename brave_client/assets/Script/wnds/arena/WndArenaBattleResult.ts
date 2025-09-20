import { Loader } from "../../api/io/Loader";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { Spine } from "../../api/nodes/Spine";
import { CDItem } from "../../data/excel/CDItem";
import { CDStrength } from "../../data/excel/CDStrength";
import { E_ItemType } from "../../data/defs/item/E_ItemType";
import { SDDrop } from "../../data/server/SDDrop";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { E_Consts } from "../../consts/Consts";
import { AudioMgr } from "../../api/audio/AudioMgr";
import { E_Camp } from "../../data/defs/server_fight/E_Camp";
import { ArenaRecordPlayer } from "../../data/struct/ArenaRecordPlayer";
import { MyServer } from "../../data/MyServer";
import { WndIconUtils } from "../utils/WndIconUtils";
import { CDArenaGlobal } from "../../data/excel/CDArenaGlobal";
import { E_ArenaGlobal } from "../../data/defs/arena/E_ArenaGlobal";

/**战斗结算界面*/
export class WndArenaBattleResult extends PrefabUIWnd {

    /**战斗结果*/
    private isWin = false;
    private rewardDt: SDDrop = null; //奖励数据
    /**玩家信息 */
    private arenaPData: any = null;
    strengthDt: CDStrength[] = []; //跳转数据

    //初始化
    public init(reward: string, iswin: boolean, arenaData: any): void {
        this.loadUIPrefab('arena/arenaBattleResult');
        this.isWin = iswin;
        this.arenaPData = arenaData;
        this.dealRewardDt(reward);
    }


    public destroy(): boolean {
        if (this.rewardDt) {
            this.rewardDt.destroy();
            this.rewardDt = null;
        }
        return super.destroy();
    }


    //处理奖励数据
    private dealRewardDt(data: string) {
        //拷贝变强数据
        for (let i = 0; i < CDStrength.datas.getValues().length; ++i) {
            this.strengthDt.push(CDStrength.datas.getValues()[i]);
        }
        //处理奖励数据
        if (data) {
            //解析json
            this.rewardDt = SDDrop.create();
            try {
                this.rewardDt.initByDropString(data);
            }
            catch (e) {
                SuspendTip.add('解析奖励数据失败');
                this.close();
                return;
            }
        }
    }

    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        node.on(cc.Node.EventType.TOUCH_END, () => {
            this.close();
        }, this)

        this.setInfo();
    }

    //界面信息
    setInfo() {
        let data = this.arenaPData.newRecord;
        let spinePath = this.isWin ? 'zhandoushengli/zhandoushengli' : 'zhandoushibai/zhandoushibai';
        let musicPath = this.isWin ? 'battle_tongguan' : 'battle_dead';
        let starNode = NodeUtils.getChildByName(this.prefabUINode, 'starNode');
        let clickTips_lb = NodeUtils.getChildByName(this.prefabUINode, 'clickTips_lb');
        let detail_bg = NodeUtils.getChildByName(this.prefabUINode, 'detail_bg');
        starNode.active = this.isWin ? true : false;
        clickTips_lb.getComponent(cc.Label).string = LanguageUtils.getV(673);
        let winPlayer: ArenaRecordPlayer = data.winCamp === E_Camp.Left ? data.leftPlayer : data.rightPlayer;
        let losePlayer: ArenaRecordPlayer = data.winCamp === E_Camp.Left ? data.rightPlayer : data.leftPlayer;
        /**自身信息 */
        let selfData = this.isWin ? winPlayer : losePlayer;
        /**基础信息 */
        let base = selfData.player;
        /**玩家信息(头像昵称啥的) */
        let info = base.snapshot.playerInfo;
        //顶部信息
        {

            let paimTitle = NodeUtils.getChildByName(detail_bg, 'paimTitle');
            let upNum = NodeUtils.getChildByName(detail_bg, 'upNum');
            let changeNum = NodeUtils.getChildByName(detail_bg, 'changeNum');
            /**排名箭头 */
            let upSp = NodeUtils.getChildByName(detail_bg, 'upSp');
            paimTitle.getComponent(cc.Label).string = LanguageUtils.getV(1614);
            //竞技排名
            upNum.getComponent(cc.Label).string = (base.rankIndex >= 0 && base.rankIndex != null) ? ('' + (base.rankIndex + selfData.rankIndexUpdate + 1)) : LanguageUtils.getV(482);
            /**是否是上升排名 */
            let isUp = selfData.rankIndexUpdate > 0 ? false : true;
            let color = isUp ? cc.Color.GREEN : cc.Color.RED
            /**排名上升值 */
            changeNum.active = selfData.rankIndexUpdate !== 0 && (base.rankIndex > 0);
            changeNum.color = color;
            let change = selfData.rankIndexUpdate > 0 ? ('-' + selfData.rankIndexUpdate) : ('+' + Math.abs(selfData.rankIndexUpdate));
            changeNum.getComponent(cc.Label).string = "" + change;
            /**箭头根路径*/
            let pathRoot = 'images/mianban/';
            /**箭头类型图片名 */
            let arrowPath = isUp ? 'zhuangbei_shangsheng' : 'zhuangbei_xiajiang';
            upSp.active = selfData.rankIndexUpdate !== 0 && (base.rankIndex > 0);
            Loader.loadDynamicSprite(upSp, pathRoot + arrowPath);
            /**战胜 或被战胜 */
            let winTitle = NodeUtils.getChildByName(detail_bg, 'winTitle');
            let winName = NodeUtils.getChildByName(winTitle, 'winName');
            let k = this.isWin ? 1615 : 1616;
            winTitle.getComponent(cc.Label).string = LanguageUtils.getV(k);
            winName.getComponent(cc.Label).string = this.isWin ? losePlayer.player.snapshot.playerInfo.nickname :
                winPlayer.player.snapshot.playerInfo.nickname;
        }
        //奖励
        {
            let reward_title = NodeUtils.getChildByName(this.prefabUINode, 'reward_title');
            let jifen = NodeUtils.getChildByName(detail_bg, 'jifen');
            let jifenbi = NodeUtils.getChildByName(detail_bg, 'jifenbi');
            let jifenchangeNum = NodeUtils.getChildByName(jifen, 'changeNum');
            let jifenupSp = NodeUtils.getChildByName(jifen, 'upSp');
            let jifenNum = NodeUtils.getChildByName(jifen, 'num');
            jifen.getComponent(cc.Label).string = LanguageUtils.getV(1608);
            jifenbi.getComponent(cc.Label).string = LanguageUtils.getV(1617);

            /**是否是上升积分 */
            let isUp = selfData.arenaScoreUpdate >= 0 ? true : false;
            let color = isUp ? cc.Color.GREEN : cc.Color.RED
            jifenchangeNum.color = color;
            jifenchangeNum.getComponent(cc.Label).string = '' + (selfData.arenaScoreUpdate > 0
                ? '+' + selfData.arenaScoreUpdate : selfData.arenaScoreUpdate);
            /**箭头根路径*/
            let pathRoot = 'images/mianban/';
            /**箭头类型图片名 */
            let arrowPath = isUp ? 'zhuangbei_shangsheng' : 'zhuangbei_xiajiang';
            Loader.loadDynamicSprite(jifenupSp, pathRoot + arrowPath);
            let totalJifen = base.arenaScore + selfData.arenaScoreUpdate;
            jifenNum.getComponent(cc.Label).string = "" + totalJifen;
            jifenupSp.active = selfData.arenaScoreUpdate > 0;
            jifenchangeNum.active = selfData.arenaScoreUpdate > 0;

            let jifenbiNum = NodeUtils.getChildByName(jifenbi, 'num');
            let jifenbiupSp = NodeUtils.getChildByName(jifenbi, 'upSp');
            reward_title.getComponent(cc.Label).string = LanguageUtils.getV(614);
            //初始化奖励列表
            if (this.rewardDt) {
                //可叠加道具
                {
                    const ks = this.rewardDt.itemMap.getKeys();
                    const vs = this.rewardDt.itemMap.getValues();
                    for (let i = 0, len = ks.length; i < len; i++) {
                        const config = CDItem.getData(ks[i]);
                        if (config) {
                            Loader.loadDynamicSprite(jifenbiupSp, WndIconUtils.getItemIconUrl(ks[i]));
                            jifenbiNum.getComponent(cc.Label).string = '' + vs[i];
                        }
                        else {
                            console.error('drop info error , drop id = ' + ks[i] + '.');
                        }
                    }
                }
            }


        }

        this.createSpine(spinePath);
        this.playerMusic(musicPath);
    }

    /**音效 */
    private playerMusic(path: string) {

        AudioMgr.play(path, null, false, E_Consts.EFFGROUP);
    }

    /**胜利失败特效 */
    private createSpine(spinePath: string) {
        let title_sp = NodeUtils.getChildByName(this.prefabUINode, 'title_sp');
        Spine.createAsync(spinePath, (sp) => {
            if (!sp) {
                return;
            }
            title_sp.addChild(sp);
            let aN = this.isWin ? 'zhandoushengli' : 'zhandoushibai';
            sp.play(aN, false);
        }, title_sp)
    }


    //详细信息
    private setDetailInfo() {

    }


    /**
     * 根据order排序
     * @param m1 
     * @param m2 
     */
    private sortByMissionOrder2(m1: CDStrength, m2: CDStrength): number {
        if (m1.order !== m2.order) {
            return m1.order - m2.order;
        }
        return m1.id - m2.id;
    }
}