import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Post, PostStatus } from './entities/post.entity';
import { PostPlatform } from './entities/post-platform.entity';
import { PostFavorite } from './entities/post-favorite.entity';
import { Platform } from '../platforms/entities/platform.entity';
import { User } from '../users/entities/user.entity';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { FilterPostsDto } from './dto/filter-posts.dto';

@Injectable()
export class PostsService {
  constructor(
    @InjectRepository(Post) private readonly postRepository: Repository<Post>,
    @InjectRepository(PostPlatform) private readonly postPlatformRepository: Repository<PostPlatform>,
    @InjectRepository(PostFavorite) private readonly postFavoriteRepository: Repository<PostFavorite>,
    @InjectRepository(Platform) private readonly platformRepository: Repository<Platform>,
    @InjectRepository(User) private readonly userRepository: Repository<User>,
  ) {}

  async findAll(filters?: FilterPostsDto): Promise<Post[]> {
    const queryBuilder = this.postRepository
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.user', 'user')
      .leftJoinAndSelect('post.category', 'category')
      .leftJoinAndSelect('post.postPlatforms', 'postPlatforms')
      .leftJoinAndSelect('postPlatforms.platform', 'platform')
      .orderBy('post.createdAt', 'DESC');

    if (filters?.categoryId) {
      queryBuilder.andWhere('post.category_id = :categoryId', { categoryId: filters.categoryId });
    }

    if (filters?.status) {
      queryBuilder.andWhere('post.status = :status', { status: filters.status });
    }

    if (filters?.userId) {
      queryBuilder.andWhere('post.user_id = :userId', { userId: filters.userId });
    }

    if (filters?.platform) {
      queryBuilder.andWhere('platform.name = :platform', { platform: filters.platform });
    }

    if (filters?.favoritesOnly && filters.userId) {
      queryBuilder
        .innerJoin('post.favorites', 'favorite')
        .andWhere('favorite.user_id = :userId', { userId: filters.userId });
    }

    return queryBuilder.getMany();
  }

  async findOne(id: string): Promise<Post> {
    const post = await this.postRepository.findOne({
      where: { id },
      relations: {
        user: true,
        category: true,
        postPlatforms: { platform: true },
        favorites: true,
      },
    });

    if (!post) {
      throw new NotFoundException(`Post con ID ${id} no encontrado`);
    }

    return post;
  }

  async create(userId: string, createPostDto: CreatePostDto): Promise<Post> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException(`Usuario con ID ${userId} no encontrado`);
    }

    if (createPostDto.platforms.length === 0) {
      throw new BadRequestException('Debes seleccionar al menos una plataforma');
    }

    const platforms = await this.platformRepository.find({
      where: { name: In(createPostDto.platforms) },
    });

    if (platforms.length !== createPostDto.platforms.length) {
      const foundNames = platforms.map((p) => p.name);
      const notFound = createPostDto.platforms.filter((name) => !foundNames.includes(name));
      throw new BadRequestException(`Plataformas no encontradas: ${notFound.join(', ')}`);
    }

    const post = this.postRepository.create({
      title: createPostDto.title,
      content: createPostDto.content,
      characterCount: createPostDto.content.length,
      status: createPostDto.status || PostStatus.Draft,
    });

    post.user = user;
    if (createPostDto.categoryId) {
      post.category = { id: createPostDto.categoryId } as any;
    }

    const savedPost = await this.postRepository.save(post);
    await this.attachPlatforms(savedPost, createPostDto.platforms);

    return this.findOne(savedPost.id);
  }

  async update(id: string, userId: string, updatePostDto: UpdatePostDto): Promise<Post> {
    const post = await this.findOne(id);

    if (post.user.id !== userId) {
      throw new BadRequestException('No tienes permiso para editar este post');
    }

    if (updatePostDto.title) post.title = updatePostDto.title;
    if (updatePostDto.content) {
      post.content = updatePostDto.content;
      post.characterCount = updatePostDto.content.length;
    }
    if (updatePostDto.categoryId !== undefined) {
      post.category = { id: updatePostDto.categoryId } as any;
    }
    if (updatePostDto.status) post.status = updatePostDto.status;

    if (updatePostDto.platforms) {
      await this.postPlatformRepository.delete({ postId: id });
      await this.attachPlatforms(post, updatePostDto.platforms);
    }

    await this.postRepository.save(post);
    return this.findOne(id);
  }

  async remove(id: string, userId: string): Promise<void> {
    const post = await this.findOne(id);

    if (post.user.id !== userId) {
      throw new BadRequestException('No tienes permiso para eliminar este post');
    }

    await this.postRepository.softDelete(id);
  }

  async addFavorite(userId: string, postId: string): Promise<void> {
    await this.findOne(postId);
    
    const existing = await this.postFavoriteRepository.findOne({
      where: { userId, postId },
    });

    if (existing) {
      throw new BadRequestException('Este post ya está en tus favoritos');
    }

    const favorite = this.postFavoriteRepository.create({ userId, postId });
    await this.postFavoriteRepository.save(favorite);
  }

  async removeFavorite(userId: string, postId: string): Promise<void> {
    const result = await this.postFavoriteRepository.delete({ userId, postId });

    if (result.affected === 0) {
      throw new NotFoundException('Este post no está en tus favoritos');
    }
  }

  async getUserFavorites(userId: string): Promise<Post[]> {
    const favorites = await this.postFavoriteRepository.find({
      where: { userId },
      relations: {
        post: {
          user: true,
          category: true,
          postPlatforms: { platform: true },
        },
      },
    });

    return favorites.map((fav) => fav.post);
  }

  private async attachPlatforms(post: Post, platformNames: string[]): Promise<void> {
    const platforms = await this.platformRepository.find({ 
      where: { name: In(platformNames) } 
    });
    
    const links = platforms.map((platform) => 
      this.postPlatformRepository.create({ 
        postId: post.id,
        platformName: platform.name,
        post,
        platform 
      })
    );
    
    await this.postPlatformRepository.save(links);
  }
}

