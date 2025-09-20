import { AudioMgr } from "../../api/audio/AudioMgr";
import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { E_Consts } from "../../consts/Consts";
import { MyServer } from "../../data/MyServer";
import { E_PlayerInfo, PlayerInfo } from "../../data/struct/PlayerInfo";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { GameMain } from "../../game/GameMain";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { WndIconUtils } from "../utils/WndIconUtils";
import WndchangeHead from "./WndchangeHead";
import WndChangeName from "./WndChangeName";
import Wndlanguage from "./Wndlanguage";
import WndRedeem from "./WndRedeem";


export default class WndSettings extends PrefabUIWnd {
    private isOpenMusic: boolean = false;  //是否开启背景音乐
    private musicVolume: number = 1;      //音乐音量
    private isOpenEffic: boolean = false;   //是否开启音效
    private efficVolume: number = 0.5;      //音效音量
    /**
     * 初始化窗体
     */
    public init(): void {
        this.loadUIPrefab('settings/settings');
        const server = MyServer.sdPlayer.server;
        console.warn('当前开服时间:' + (new Date(server.createTime)));
    }

    public close() {
        super.close()
        Loader.setLocalStorage(E_Consts.RememberMusicCheckFlag, this.isOpenMusic + '');
        Loader.setLocalStorage(E_Consts.RememberEffectCheckFlag, this.isOpenEffic + '');
        Loader.setLocalStorage(E_Consts.RememberMusicVolumeFlag, this.musicVolume.toFixed(2));
        Loader.setLocalStorage(E_Consts.RememberEffectVolumeFlag, this.efficVolume.toFixed(2));
    }
    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        NodeUtils.touchNodesOutside([node], this);

        this.infoSettings()
        this.audioSettings()
        this.extraSettings()
    }

    /**玩家信息 */
    private infoSettings() {
        const head = cc.find('toux', this.prefabUINode)
        const name = cc.find('name_lab', head).getComponent(cc.Label)
        const id = cc.find('id_lab', head).getComponent(cc.Label)
        const modify = cc.find('modify', head)

        // 头像
        const changeIcon = (id: number) => {
            let head = NodeUtils.getChildByName(this.prefabUINode, 'toux_01');
            let path = WndIconUtils.getPlayerHeadIconUrl(id);
            Loader.loadDynamicSprite(head, path);

        }
        let curheadId = MyServer.sdPlayer.playerInfo.headIcon;
        changeIcon(curheadId);

        // 昵称
        const modifyName = () => {
            name.string = MyServer.sdPlayer.playerInfo.nickname;

        };
        modifyName();

        //id
        const userId = () => {
            id.string = MyServer.sdPlayer.userId.toString();
        };
        userId()

        IAsync.on(PlayerInfo.EVENT_ID, this.prefabUINode, (k: number) => {
            if (k === E_PlayerInfo.NICKNAME) {
                modifyName();
            }
        });

        IAsync.on(IAsync.getEventId(E_AsyncEvent.ChangeHead), this, (iconID: number) => {
            changeIcon(iconID);
        });

        Button.addDefaultListener(modify, () => {
            WndChangeName.open();
        })



    }


    /**音效相关 */
    musicSlider: cc.Slider = null
    effectSlider: cc.Slider = null
    musicProgress: cc.Node = null
    effectProgress: cc.Node = null
    private audioSettings() {
        // 背景音乐
        let musicOpen = Loader.getLocalStorage(E_Consts.RememberMusicCheckFlag);
        let musicVolume = Loader.getLocalStorage(E_Consts.RememberMusicVolumeFlag);
        this.isOpenMusic = musicOpen == 'true' ? true : false;
        let musicVol = musicVolume ? parseFloat(musicVolume) : this.musicVolume;
        this.musicVolume = musicVol;

        let music = cc.find('music', this.prefabUINode);
        music.getComponent(cc.Toggle).isChecked = this.isOpenMusic;
        music.getComponent(cc.Toggle).node.on('toggle', this.updataCheck, this);
        music.getChildByName('on').active = !this.isOpenMusic;

        this.musicSlider = cc.find('music_lab/music_slider', this.prefabUINode).getComponent(cc.Slider);
        this.musicProgress = cc.find('music_progress', this.musicSlider.node);
        this.musicSlider.progress = this.musicVolume;
        this.musicSlider.node.on('slide', this.updataProgress, this);

        let effectOpen = Loader.getLocalStorage(E_Consts.RememberEffectCheckFlag);
        this.isOpenEffic = effectOpen == 'true' ? true : false;

        let efficVolume = Loader.getLocalStorage(E_Consts.RememberEffectVolumeFlag);
        let efficVol = efficVolume ? parseFloat(efficVolume) : this.efficVolume;
        this.efficVolume = efficVol;

        let effect = cc.find('effect', this.prefabUINode);
        effect.getComponent(cc.Toggle).isChecked = this.isOpenEffic;
        effect.getChildByName('on').active = !this.isOpenEffic;;
        this.effectSlider = cc.find('effect_lab/effect_slider', this.prefabUINode).getComponent(cc.Slider);
        this.effectProgress = cc.find('effect_progress', this.effectSlider.node);
        this.effectSlider.progress = this.efficVolume;
        effect.getComponent(cc.Toggle).node.on('toggle', this.updataCheck, this);
        this.effectSlider.node.on('slide', this.updataProgress, this);
        this.updataProgress(this.musicSlider);
        this.updataProgress(this.effectSlider);
    }

    /**设置开关*/
    private updataCheck(toggle: cc.Toggle) {
        switch (toggle.node.name) {
            case 'music':
                if (!toggle.isChecked) {
                    this.musicSlider.handle.interactable = false;
                    this.musicSlider.node.pauseSystemEvents(true);
                    this.isOpenMusic = false;
                    Loader.setLocalStorage(E_Consts.RememberMusicCheckFlag, this.isOpenMusic + '');
                    AudioMgr.stop('bg');
                } else {
                    this.musicSlider.handle.interactable = true;
                    this.musicSlider.node.resumeSystemEvents(true);

                    this.isOpenMusic = true;
                    Loader.setLocalStorage(E_Consts.RememberMusicCheckFlag, this.isOpenMusic + '');
                    AudioMgr.play('bg', this.musicVolume, true, E_Consts.MUSICGROUP);

                }
                break;
            case 'effect':
                if (!toggle.isChecked) {
                    this.effectSlider.handle.interactable = false;
                    this.effectSlider.node.pauseSystemEvents(true);
                    this.isOpenEffic = false;
                    Loader.setLocalStorage(E_Consts.RememberEffectCheckFlag, this.isOpenEffic + '');
                } else {
                    this.effectSlider.handle.interactable = true;
                    this.effectSlider.node.resumeSystemEvents(true);
                    this.isOpenEffic = true;
                    Loader.setLocalStorage(E_Consts.RememberEffectCheckFlag, this.isOpenEffic + '');
                }
                break;
        }
        toggle.node.getChildByName('on').active = !toggle.isChecked
    }

    /**设置音量*/
    private updataProgress(slider: cc.Slider) {
        if (slider === this.musicSlider) {
            this.setMusicProgress(slider.progress)
            this.musicVolume = slider.progress;
            //console.log(this.musicVolume);
            AudioMgr.setGroupVolume(E_Consts.MUSICGROUP, parseFloat(this.musicVolume.toFixed(1)));
            return;
        }

        if (slider === this.effectSlider) {
            this.setEffectProgress(slider.progress);
            this.efficVolume = slider.progress;
            Loader.setLocalStorage(E_Consts.RememberEffectVolumeFlag, this.efficVolume.toFixed(1));
           // AudioMgr.setGroupVolume(E_Consts.EFFGROUP, parseFloat(this.efficVolume.toFixed(1)));
            return;
        }
    }

    /**
     * //设置音乐音量进度条
     * @param value 音量大小
     */
    private setMusicProgress(value: number) {
        this.musicProgress.width = (this.musicSlider.node.width - 4) * value;
    }

    /**
     * //设置音效音量进度条
     * @param value 音量大小
     */
    private setEffectProgress(value: number) {
        this.effectProgress.width = (this.effectSlider.node.width - 4) * value;
    }

    /**额外功能 */
    private extraSettings() {
        const supportBtn = cc.find('support/btn', this.prefabUINode)
        Button.addDefaultListener(supportBtn, () => {
            cc.log(`打开客服中心`)
        })
        const redeemBtn = cc.find('redeem/btn', this.prefabUINode)
        Button.addDefaultListener(redeemBtn, () => {
            WndRedeem.open();
        })
        const languageBtn = cc.find('language/btn', this.prefabUINode)
        Button.addDefaultListener(languageBtn, () => {
            Wndlanguage.open();
            cc.log(`打开切换语言`)
        })

        const quit = cc.find('quit', this.prefabUINode)
        Button.addDefaultListener(quit, () => {
            cc.log(`退回登录界面`)
            GameMain.reLogin()
        })

        const head = cc.find('toux/toux_01', this.prefabUINode)
        Button.addDefaultListener(head, () => {
            WndchangeHead.open();
        })
    }
}
