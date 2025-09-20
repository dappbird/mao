import { Byte } from '../../api/io/Byte';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';



/**世界boss排名奖励属性枚举*/
export const enum E_WorldBossRankReward {
	/**时间*/
	TIME = 0,
	/**名次*/
	RANK_INDEX = 1,
	/**得分*/
	RANK_SCORE = 2,
	/**枚举数量*/
	EnumCount = 3
}


/**世界boss排名奖励*/
export class WorldBossRankReward {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_WORLD_BOSS_RANK_REWARD_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_WORLD_BOSS_RANK_REWARD_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: WorldBossRankReward[] = [];

	/**创建入口*/
	public static create(json?: string): WorldBossRankReward {
		const c = this.POOL.pop() || new WorldBossRankReward();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**时间 (long)*/
	protected _time: number;
	/**名次 (uint32)*/
	protected _rankIndex: number;
	/**得分 (long)*/
	protected _rankScore: number;


	/**构建函数-私有，防止外部创建*/
	private constructor() {
	}


	/**释放*/
	public destroy(): void {
		if (this._destroyed) {
			return;
		}
		this._destroyed = true;
		this.resetProperty(true);
		if (WorldBossRankReward.POOL.indexOf(this) === -1) {
			WorldBossRankReward.POOL.push(this);
		}
	}

	/**时间*/
	public get time() {
		return this._time;
	}


	/**时间*/
	public set time(v: number) {
		this._time = v;
	}


	/**名次*/
	public get rankIndex() {
		return this._rankIndex;
	}


	/**名次*/
	public set rankIndex(v: number) {
		this._rankIndex = v;
	}


	/**得分*/
	public get rankScore() {
		return this._rankScore;
	}


	/**得分*/
	public set rankScore(v: number) {
		this._rankScore = v;
	}



	/**通过枚举获取值*/
	public getV(k: E_WorldBossRankReward): any {
		switch (k) {
			case E_WorldBossRankReward.TIME: return this._time;
			case E_WorldBossRankReward.RANK_INDEX: return this._rankIndex;
			case E_WorldBossRankReward.RANK_SCORE: return this._rankScore;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_WorldBossRankReward, v: any): void {
		switch (k) {
			case E_WorldBossRankReward.TIME: this._time = v; break;
			case E_WorldBossRankReward.RANK_INDEX: this._rankIndex = v; break;
			case E_WorldBossRankReward.RANK_SCORE: this._rankScore = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//时间
		this._time = 0;
		//名次
		this._rankIndex = 0;
		//得分
		this._rankScore = 0;
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._time) {
			json.time = this._time;
		}
		if (this._rankIndex) {
			json.rankIndex = this._rankIndex;
		}
		if (this._rankScore) {
			json.rankScore = this._rankScore;
		}

		return toString ? JSON.stringify(json) : json;
	}


	/**反序列化*/
	public parse(jsonv: string | any): this {
		this.resetProperty();
		if (!jsonv) {
			return this;
		}
		const json = typeof (jsonv) === 'string' ? JSON.parse(jsonv) : jsonv;
		if (json.time) {
			this._time = json.time;
		}
		if (json.rankIndex) {
			this._rankIndex = json.rankIndex;
		}
		if (json.rankScore) {
			this._rankScore = json.rankScore;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		byte.writeLongNumber(this._time);
		byte.writeUint32(this._rankIndex);
		byte.writeLongNumber(this._rankScore);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._time = byte.readLongNumber();
		this._rankIndex = byte.readUint32();
		this._rankScore = byte.readLongNumber();
		return this;
	}


	/**克隆*/
	public clone(): WorldBossRankReward {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = WorldBossRankReward.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = WorldBossRankReward.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];
			//时间
			if (idx === E_WorldBossRankReward.TIME) {
				const oldv = this._time;
				this._time = us[i + 1];
				IAsync.dispatch(eventID, idx, this._time, oldv);
				i += 2;
				continue;
			}
			//名次
			if (idx === E_WorldBossRankReward.RANK_INDEX) {
				const oldv = this._rankIndex;
				this._rankIndex = us[i + 1];
				IAsync.dispatch(eventID, idx, this._rankIndex, oldv);
				i += 2;
				continue;
			}
			//得分
			if (idx === E_WorldBossRankReward.RANK_SCORE) {
				const oldv = this._rankScore;
				this._rankScore = us[i + 1];
				IAsync.dispatch(eventID, idx, this._rankScore, oldv);
				i += 2;
				continue;
			}

			console.error('[Struct Data] can not find enum in WorldBossRankReward with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: WorldBossRankReward): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		if (this._time !== other._time) {
			updates.push(E_WorldBossRankReward.TIME, this._time);
		}
		if (this._rankIndex !== other._rankIndex) {
			updates.push(E_WorldBossRankReward.RANK_INDEX, this._rankIndex);
		}
		if (this._rankScore !== other._rankScore) {
			updates.push(E_WorldBossRankReward.RANK_SCORE, this._rankScore);
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(WorldBossRankReward.TOTAL_EVENT_ID, this.getV(0));
	}

}
