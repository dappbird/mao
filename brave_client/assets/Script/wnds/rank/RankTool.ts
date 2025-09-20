import { IAsync } from "../../api/event/IAsync";
import { StringUtils } from "../../api/utils/StringUtils";
import { MyServer } from "../../data/MyServer";
import { SDPlayer } from "../../data/server/SDPlayer";
import { SDRank } from "../../data/server/SDRank";
import { SDTrainTower } from "../../data/server/SDTrialTower";
import { ArenaRankPlayer } from "../../data/struct/ArenaRankPlayer";
import { RankComSnapshotClient } from "../../data/struct/RankComSnapshotClient";
import { TrialTowerSnapshotClient } from "../../data/struct/TrialTowerSnapshotClient";
import { WorldBossSnapshotClient } from "../../data/struct/WorldBossSnapshotClient";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { COMMON_RANK_BTN_TYPE } from "./WndRank";


/**排行榜工具类 */
export default class RankTool {


    /**获取排行数据
     * 
     * @param type 类型
     * @param cb 回调
     * @param endIdx 请求排名结束索引
     */
    public static getRankDataByType(type: COMMON_RANK_BTN_TYPE, endIdx: number, cb: Function) {
        switch (type) {
            case COMMON_RANK_BTN_TYPE.shijieboss: {
                IAsync.on(Proto.reqWorldBossRank(0, endIdx, true, true), this, (code: number, startIndex: number, endIndex: number,
                    snapshotList: WorldBossSnapshotClient[], selfIndex: number, allCount: number) => {
                    if (0 === code) {
                        if (cb) {
                            cb(snapshotList, selfIndex);
                        }
                    }
                    return true;
                });
                break;
            }
            case COMMON_RANK_BTN_TYPE.shilianta: {

                IAsync.on(Proto.reqTrialTowerRank(0, endIdx, true), this, (code: number,
                    selfIndex: number, list: TrialTowerSnapshotClient[]) => {
                    if (0 === code) {
                        if (cb) {
                            cb(list, selfIndex);
                        }
                    }
                    return true;
                });
                break;
            }

            case COMMON_RANK_BTN_TYPE.zhanli: {
                IAsync.on(Proto.reqComRank(SDRank.RANK_NAME_FightScore, 0, endIdx, true), this, (code: number,
                    startIndex, endIndex, rankPlayerList: RankComSnapshotClient[], selfIndex: number, allCount, rankName) => {
                    if (rankName == SDRank.RANK_NAME_FightScore) {
                        if (0 === code) {
                            if (cb) {
                                cb(rankPlayerList, selfIndex);
                            }
                        }
                        return true;
                    }

                });
                break;
            }
            case COMMON_RANK_BTN_TYPE.zhuxian: {
                IAsync.on(Proto.reqComRank(SDRank.RANK_NAME_MainChapter, 0, endIdx, true), this, (code: number,
                    startIndex, endIndex, rankPlayerList: RankComSnapshotClient[], selfIndex: number, allCount, rankName) => {
                    if (rankName == SDRank.RANK_NAME_MainChapter) {
                        if (0 === code) {
                            if (cb) {
                                cb(rankPlayerList, selfIndex);
                            }
                        }
                        return true;
                    }
                });
                break;
            }
            case COMMON_RANK_BTN_TYPE.jingji: {
                IAsync.on(Proto.reqArenaRank(0, endIdx, true), this, (code: number,
                    startIndex, endIndex, rankPlayer: ArenaRankPlayer[], selfIndex, allCount) => {
                    if (0 === code) {
                        if (cb) {
                            cb(rankPlayer, selfIndex);
                        }
                    }
                    return true;
                });
                break;
            }
        }

    }

    /**获取排行数值 */
    public static getScoreByType(type: COMMON_RANK_BTN_TYPE, data: any): string {
        let num = null;
        switch (type) {
            case COMMON_RANK_BTN_TYPE.shijieboss: {
                num = data.maxScore;
                break;
            }
            case COMMON_RANK_BTN_TYPE.shilianta: {
                num = data.stageIndex;
                break;
            }
            case COMMON_RANK_BTN_TYPE.jingji: {
                num = data.arenaScore;
                break;
            }
            case COMMON_RANK_BTN_TYPE.zhanli: {
                num = data.score;
                break;
            }
            case COMMON_RANK_BTN_TYPE.zhuxian: {
                num = data.score;
                break;
            }
        }
        let showNum = COMMON_RANK_BTN_TYPE.jingji === type ? num : StringUtils.getBigNumberShow(num);
        return showNum;
    }

    /**设置顶部层数标题信息 */
    public static setViewComByType(showType: COMMON_RANK_BTN_TYPE, lb: cc.Node) {
        switch (showType) {
            case COMMON_RANK_BTN_TYPE.shijieboss: {
                lb.getComponent(cc.Label).string = LanguageUtils.getV(1523);
                break;
            }
            case COMMON_RANK_BTN_TYPE.shilianta: {
                lb.getComponent(cc.Label).string = LanguageUtils.getV(1524);
                break;
            }
            case COMMON_RANK_BTN_TYPE.jingji: {
                lb.getComponent(cc.Label).string = LanguageUtils.getV(1525);
                break;
            }
            case COMMON_RANK_BTN_TYPE.zhanli: {
                lb.getComponent(cc.Label).string = LanguageUtils.getV(1521);
                break;
            }
            case COMMON_RANK_BTN_TYPE.zhuxian: {
                lb.getComponent(cc.Label).string = LanguageUtils.getV(1522);
                break;
            }

        }
    }

    /**获取自己排行信息 */
    public static getSelfScoreByType(type) {
        let sdp = MyServer.sdPlayer;
        let num = null;
        switch (type) {
            case COMMON_RANK_BTN_TYPE.shijieboss: {
                num = sdp.worldBoss.maxScore;
                break;
            } case COMMON_RANK_BTN_TYPE.zhanli: {
                num = SDPlayer.getFightScore(sdp);
                break;
            } case COMMON_RANK_BTN_TYPE.zhuxian: {
                num = sdp.battleStage.battleStageId;
                break;
            } case COMMON_RANK_BTN_TYPE.jingji: {
                num = sdp.arena.arenaScore;
                break;
            } case COMMON_RANK_BTN_TYPE.shilianta: {
                num = StringUtils.getBigNumberShow(SDTrainTower.getStageIndex(sdp.trialTower.stageId));
                break;
            }
        }
        let showNum = COMMON_RANK_BTN_TYPE.jingji === type ? num : StringUtils.getBigNumberShow(num);
        return showNum;
    }


    /**
     * 
     * @param type COMMON_RANK_BTN_TYPE
     * @param resType 提取资源名字类型 0前三名背景  1标题背景 2横幅
     */
    public static getTopThreeBgResRoot(type: COMMON_RANK_BTN_TYPE, resType: number) {
        let root = '';
        let titleRoot = '';
        let bgRoot = '';
        switch (type) {
            case COMMON_RANK_BTN_TYPE.shijieboss: {
                root = 'paihang_boss_0';
                titleRoot = 'paihang_biaoti_04';
                bgRoot = 'boss_bg';
                break;
            } case COMMON_RANK_BTN_TYPE.zhanli: {
                root = 'paihang_zhanli_0';
                titleRoot = 'paihang_biaoti_03';
                bgRoot = 'zhanli_bg';
                break;
            } case COMMON_RANK_BTN_TYPE.zhuxian: {
                root = 'paihang_zhuxian_0';
                titleRoot = 'paihang_biaoti_02';
                bgRoot = 'zhuxian_bg';
                break;
            } case COMMON_RANK_BTN_TYPE.jingji: {
                root = 'paihang_jingji_0';
                titleRoot = 'paihang_biaoti_04';
                bgRoot = 'jingji_bg';
                break;
            } case COMMON_RANK_BTN_TYPE.shilianta: {
                root = 'paihang_shilian_0';
                titleRoot = 'paihang_biaoti_01';
                bgRoot = 'shilian_bg';
                break;
            }
        }
        let imgRoot = 'images/rank/';
        if (resType === 0) {
            return (imgRoot + root);
        } else if (resType === 1) {
            return (imgRoot + titleRoot);
        } else if (resType === 2) {
            return (imgRoot + bgRoot);
        }
        return '';
    }

}
