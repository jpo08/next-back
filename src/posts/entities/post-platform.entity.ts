import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Post } from './post.entity';
import { Platform } from '../../platforms/entities/platform.entity';

@Entity('post_platform')
export class PostPlatform {
  @PrimaryColumn('uuid', { name: 'post_id' })
  postId: string;

  @PrimaryColumn('varchar', { name: 'platform_name', length: 100 })
  platformName: string;

  @ManyToOne(() => Post, (post) => post.postPlatforms, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'post_id' })
  post: Post;

  @ManyToOne(() => Platform, (platform) => platform.postPlatforms, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'platform_name', referencedColumnName: 'name' })
  platform: Platform;
}

