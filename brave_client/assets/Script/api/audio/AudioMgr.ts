
/**
 * 音乐类
 */

import { E_Consts } from "../../consts/Consts";
import { Loader } from "../io/Loader";

export abstract class AudioMgr {

    /**储存音乐实例 */
    public static musicRes: object = {};
    /**存储音乐id */
    public static music_ID: object = {};
    /**音乐分组 */
    public static musicGroup: object = {
        default: {}             // 默认存在一个分组
    };

    /**
     * 播放音乐
     * @param name   音乐的名字
     * @param volume 音量,没有则跟随全局音量
     * @param loop   是否循环播放
     * @param group  音乐分组,没有则默认default分组
     */
    public static play(name: string, volume?: number, loop?: boolean, group?: string): number {
        let vol: number = 0;
        if (group === E_Consts.EFFGROUP) {
            let isopen = Loader.getLocalStorage(E_Consts.RememberEffectCheckFlag);
            if (isopen == null || isopen == 'false') {
                return;
            }
            vol = +Loader.getLocalStorage(E_Consts.RememberEffectVolumeFlag);
        }
        if (group === E_Consts.MUSICGROUP) {
            let isopen = Loader.getLocalStorage(E_Consts.RememberMusicCheckFlag);
            if (isopen == null || isopen == 'false') {
                return;
            }
            vol = +Loader.getLocalStorage(E_Consts.RememberMusicVolumeFlag);
        }

        vol = vol >= 0 ? vol : 1;
        if (this.musicRes[name] == null) {
            this.loadMusic(name, vol, loop, group);
            return;
        }

        //this.pause(name);                                                            //防止出错持续播放
        this.addMusic(name, group);                                                     //把音乐添加到分组
        this.music_ID[name] = cc.audioEngine.play(this.musicRes[name], loop, vol);      //播放音乐
        return this.music_ID[name];
    }

    /**
     *  添加音乐
     */
    public static addMusic(name: string, group: string) {
        var group_obj = this.isGroup(group);
        group_obj[name] = this.musicRes[name];
    }

    /**
     * 是否存在分组,没有则创建一个分组
     * @param group 分组名字
     */
    public static isGroup(group: string): string {
        group = group || 'default';
        if (!this.musicGroup[group]) {
            this.musicGroup[group] = {};
        }
        return this.musicGroup[group];
    }

    /**
     * 关闭音乐
     * @param name  音乐的名字
     */
    public static stop(name: string) {
        if (this.music_ID[name] == null) {
            return;
        }
        cc.audioEngine.stop(this.music_ID[name]);
    }

    /**
     * 停止一个分组所有音乐
     * @param group 分组
     */
    public static stopGroupMusic(group: string) {
        var obj = this.musicGroup[group];
        if (!obj) {
            return;
        }
        for (let i in obj) {
            this.stop(i);
        }
    }

    /**
     * 停止所有音乐
     */
    public static stopAllMusic() {
        cc.audioEngine.stopAll();
    }

    /**
     * 暂停音乐
     * @param name  名字
     */
    public static pause(name: string) {
        cc.audioEngine.pause(this.music_ID[name]);
    }

    /**
     * 暂停一个分组的音乐
     * @param group 分组名称
     */
    public static pauseGroupMusic(group: string) {
        var obj = this.musicGroup[group];
        if (!obj) {
            return;
        }
        for (let i in obj) {
            this.pause(i);
        }
    }

    /**
     * 暂停所有音乐
     */
    public static pauseAllMusic() {
        cc.audioEngine.pauseAll();
    }

    /**
     * 恢复音乐
     * @param name  名字
     */
    public static resume(name: string) {
        cc.audioEngine.resume(this.music_ID[name]);
    }

    /**
     * 恢复一个分组的音乐
     * @param group 分组名称
     */
    public static resumeGroupMusic(group: string) {
        var obj = this.musicGroup[group];
        if (!obj) {
            return;
        }
        for (let i in obj) {
            this.resume(i);
        }
    }

    /**
     * 恢复所有音乐
     */
    public static resumeAllMusic() {
        cc.audioEngine.resumeAll();
    }

    /**
     * 调节单个音乐的音量
     * @param name      音乐名字
     * @param volume    音量
     */
    public static setVolume(name: string, volume: number) {
        cc.audioEngine.setVolume(this.music_ID[name], volume);
    }

    /**
     * 设置分组音量
     * @param group     分组名称
     * @param volume    音量
     */
    public static setGroupVolume(group, volume) {
        var obj = this.musicGroup[group];
        if (!obj) {
            return;
        }
        for (let i in obj) {
            this.setVolume(i, volume);
        }
    }

    /**默认分组音量 */
    public static set volume(val) {
        Loader.setLocalStorage('volume', JSON.stringify(val));
        this.setGroupVolume('default', val);
    };


    /**
     * 调节全部音乐的音量
     * @param volume    音量
     */
    public static setAllVolume(volume: number) {
        this.volume = volume;
        var obj = this.music_ID;
        for (let i in obj) {
            this.setVolume(i, volume);
        }
    }

    /**
     * 加载音乐
     * @param path      音乐名字
     * @param volume    音量
     * @param loop      是否循环
     * @param group     分组
     */
    public static loadMusic(path: string, volume: number, loop: boolean, group: string) {
        let newp = 'music/' + path;
        cc.resources.load(newp, cc.AudioClip, (err, audio: cc.AudioClip) => {
            if (err) {
                console.error('播放' + path + '失败', err);
                return;
            }
            this.musicRes[path] = audio;
            this.play(path, volume, loop, group);
        });
    }

    /**
     * 释放音乐
     * @param name  音乐名字
     */
    public static releaseMusic(name: string): cc.audioEngine.AudioState {
        if (!this.musicRes[name] || typeof this.musicRes[name] === 'string') {
            return this.musicRes[name] = null;
        }
        // AssetsManager.release(this.music[name], true);
        this.musicRes[name] = null;
    }

    public static getState(name) {
        if (this.music_ID[name] == null) {
            return;
        }
        return cc.audioEngine.getState(this.music_ID[name]);
    }
}
